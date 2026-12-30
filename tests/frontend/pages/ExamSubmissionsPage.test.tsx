
import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ExamSubmissionsPage from '../../../frontend/src/pages/ExamSubmissionsPage';
import { mockedApi, renderWithRouter } from '../helpers';
import { makeExamSubmissionRow } from '../fixtures';

vi.mock('../../../frontend/src/api');

describe('ExamSubmissionsPage', () => {
  beforeEach(() => {
    mockedApi.getExamMissing.mockResolvedValue([]);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  const renderPage = () =>
    renderWithRouter(<ExamSubmissionsPage />, {
      route: '/exams/5/submissions',
      path: '/exams/:id/submissions',
    });

  it('requests submissions using the exam ID from the route', async () => {
    mockedApi.getExamSubmissions.mockResolvedValue([]);

    renderPage();

    await waitFor(() => {
      expect(mockedApi.getExamSubmissions).toHaveBeenCalledWith(5);
    });
  });

  it('displays each submission with roll number, name, and marks', async () => {
    mockedApi.getExamSubmissions.mockResolvedValue([
      makeExamSubmissionRow({ roll_number: 'CSE-21', name: 'Ayesha', score: 18 }),
      makeExamSubmissionRow({ roll_number: 'CSE-22', name: 'Rahim', score: 0 }),
    ]);

    renderPage();

    expect(await screen.findByText('CSE-21')).toBeInTheDocument();
    expect(screen.getByText('Ayesha')).toBeInTheDocument();
    expect(screen.getByText('18 marks')).toBeInTheDocument();
    expect(screen.getByText('CSE-22')).toBeInTheDocument();
    expect(screen.getByText('Rahim')).toBeInTheDocument();
    expect(screen.getByText('0 marks')).toBeInTheDocument();
  });

  it('filters submissions by roll number without matching student names', async () => {
    mockedApi.getExamSubmissions.mockResolvedValue([
      makeExamSubmissionRow({ roll_number: 'CSE-21', name: 'Ayesha' }),
      makeExamSubmissionRow({ roll_number: 'CSE-22', name: 'Rahim' }),
    ]);

    const { user } = renderPage();
    const search = screen.getByRole('searchbox', {
      name: 'Search by roll number',
    });

    await screen.findByText('Ayesha');
    await user.type(search, 'cse-21');

    expect(screen.getByText('CSE-21')).toBeInTheDocument();
    expect(screen.queryByText('CSE-22')).not.toBeInTheDocument();

    await user.clear(search);
    await user.type(search, 'Ayesha');

    expect(screen.queryByText('CSE-21')).not.toBeInTheDocument();
    expect(screen.queryByText('CSE-22')).not.toBeInTheDocument();
  });

  it('restores all submissions when the search is cleared', async () => {
    mockedApi.getExamSubmissions.mockResolvedValue([
      makeExamSubmissionRow({ roll_number: 'CSE-21' }),
      makeExamSubmissionRow({ roll_number: 'CSE-22' }),
    ]);

    const { user } = renderPage();
    const search = screen.getByRole('searchbox', {
      name: 'Search by roll number',
    });

    await screen.findByText('CSE-21');
    await user.type(search, 'CSE-21');
    await user.clear(search);

    expect(screen.getByText('CSE-21')).toBeInTheDocument();
    expect(screen.getByText('CSE-22')).toBeInTheDocument();
  });

  it('ignores leading and trailing spaces in the search', async () => {
    mockedApi.getExamSubmissions.mockResolvedValue([
      makeExamSubmissionRow({ roll_number: 'CSE-21' }),
    ]);

    const { user } = renderPage();
    const search = screen.getByRole('searchbox', {
      name: 'Search by roll number',
    });

    await screen.findByText('CSE-21');
    await user.type(search, '  cse-21  ');

    expect(screen.getByText('CSE-21')).toBeInTheDocument();
  });

  it('shows the empty state when there are no submissions', async () => {
    mockedApi.getExamSubmissions.mockResolvedValue([]);

    renderPage();

    expect(await screen.findByText('No submissions found.')).toBeInTheDocument();
  });

  it('shows the empty state when no submissions match the search', async () => {
    mockedApi.getExamSubmissions.mockResolvedValue([
      makeExamSubmissionRow({ roll_number: 'CSE-21' }),
    ]);

    const { user } = renderPage();
    const search = screen.getByRole('searchbox', {
      name: 'Search by roll number',
    });

    await screen.findByText('CSE-21');
    await user.type(search, 'CSE-99');

    expect(screen.getByText('No submissions found.')).toBeInTheDocument();
  });

  it('shows an error instead of the empty state when the API request fails', async () => {
    mockedApi.getExamSubmissions.mockRejectedValue(
      new Error('Failed to load submissions'),
    );

    renderPage();

    expect(await screen.findByText('Failed to load submissions')).toBeInTheDocument();
    expect(screen.queryByText('No submissions found.')).not.toBeInTheDocument();
  });

  it('links back to the exams page', () => {
    mockedApi.getExamSubmissions.mockResolvedValue([]);

    renderPage();

    expect(screen.getByRole('link', { name: 'Back to exams' }))
      .toHaveAttribute('href', '/exams');
  });

  it('lists students who have not submitted and reloads when the section changes', async () => {
    mockedApi.getExamSubmissions.mockResolvedValue([]);
    mockedApi.getExamMissing.mockImplementation(async (_id, section) =>
      section === 'A1' ? [{ roll_number: '101', name: 'Ayesha' }] : [{ roll_number: '201', name: 'Rahim' }]);

    const { user } = renderPage();

    expect(await screen.findByText('Ayesha')).toBeInTheDocument();

    await user.click(screen.getByRole('combobox', { name: 'Section' }));
    await user.click(screen.getByRole('option', { name: 'B1' }));

    expect(await screen.findByText('Rahim')).toBeInTheDocument();
    expect(screen.queryByText('Ayesha')).not.toBeInTheDocument();
    expect(mockedApi.getExamMissing).toHaveBeenLastCalledWith(5, 'B1');
  });

  it('shows an error when the missing list fails to load', async () => {
    mockedApi.getExamSubmissions.mockResolvedValue([]);
    mockedApi.getExamMissing.mockRejectedValue(new Error('Failed to load missing students'));

    renderPage();

    expect(await screen.findByText('Failed to load missing students')).toBeInTheDocument();
    expect(screen.queryByText('No students are missing a submission.')).not.toBeInTheDocument();
  });
});
