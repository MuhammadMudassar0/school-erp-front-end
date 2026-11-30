'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState } from '@/components/empty-state';
import { LabeledField } from '@/components/labeled-field';
import { StudentPicker } from '@/components/student-picker';
import { useResourceList } from '@/hooks/use-resource-list';
import { ApiError, examsApi, studentsApi } from '@/lib/api';
import type { Exam, ExamScheme, OALevelGrade } from '@/lib/types';
import { useTenantId } from '@/lib/use-tenant-id';

const SCHEMES: ExamScheme[] = ['LOCAL_BOARD', 'O_A_LEVEL'];
const O_A_LEVEL_GRADES: OALevelGrade[] = ['A*', 'A', 'B', 'C', 'D', 'E'];

const EMPTY_EXAM_FORM = { name: '', board: '', scheme: 'LOCAL_BOARD' as ExamScheme, totalMarks: '' };
const EMPTY_RESULT_FORM = { studentId: '', marks: '', letterGrade: 'A' as OALevelGrade };

export default function ExamsPage() {
  const { tenantId } = useTenantId();

  const exams = useResourceList(() => examsApi.list(tenantId), [tenantId]);

  // Looked up once per page so rank lists and the student report can show
  // names instead of raw IDs, without each row fetching its own.
  const students = useResourceList(() => studentsApi.list(tenantId), [tenantId]);
  const studentLabel = (studentId: string) => {
    const student = students.data.find((s) => s.id === studentId);
    return student ? `${student.firstName} ${student.lastName}` : studentId;
  };

  const [createOpen, setCreateOpen] = useState(false);
  const [examForm, setExamForm] = useState(EMPTY_EXAM_FORM);
  const [creating, setCreating] = useState(false);

  async function handleCreateExam() {
    if (!examForm.name || !examForm.board) {
      toast.error('Name and board are required');
      return;
    }
    if (examForm.scheme === 'LOCAL_BOARD' && !examForm.totalMarks) {
      toast.error('Total marks is required for a local-board exam');
      return;
    }
    setCreating(true);
    try {
      await examsApi.create({
        tenantId,
        name: examForm.name,
        board: examForm.board,
        scheme: examForm.scheme,
        totalMarks: examForm.scheme === 'LOCAL_BOARD' ? Number(examForm.totalMarks) : undefined,
      });
      toast.success('Exam created');
      setCreateOpen(false);
      setExamForm(EMPTY_EXAM_FORM);
      exams.refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to create exam');
    } finally {
      setCreating(false);
    }
  }

  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const rankList = useResourceList(
    () => (selectedExam ? examsApi.rankList(selectedExam.id) : Promise.resolve([])),
    [selectedExam?.id],
  );

  const [resultOpen, setResultOpen] = useState(false);
  const [resultForm, setResultForm] = useState(EMPTY_RESULT_FORM);
  const [recordingResult, setRecordingResult] = useState(false);

  async function handleRecordResult() {
    if (!selectedExam || !resultForm.studentId) {
      toast.error('Select a student');
      return;
    }
    setRecordingResult(true);
    try {
      await examsApi.recordResult(selectedExam.id, {
        studentId: resultForm.studentId,
        marks: selectedExam.scheme === 'LOCAL_BOARD' ? Number(resultForm.marks) : undefined,
        letterGrade: selectedExam.scheme === 'O_A_LEVEL' ? resultForm.letterGrade : undefined,
      });
      toast.success('Result recorded');
      setResultOpen(false);
      setResultForm(EMPTY_RESULT_FORM);
      rankList.refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to record result');
    } finally {
      setRecordingResult(false);
    }
  }

  const [reportStudentId, setReportStudentId] = useState('');
  const report = useResourceList(
    () => (reportStudentId ? examsApi.resultsForStudent(tenantId, reportStudentId) : Promise.resolve([])),
    [tenantId, reportStudentId],
  );

  if (!tenantId) {
    return <EmptyState message="Set a Tenant ID above to view exams." />;
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Exams</h1>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger render={<Button>New Exam</Button>} />
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New Exam</DialogTitle>
            </DialogHeader>
            <div className="grid gap-3">
              <LabeledField
                label="Name"
                value={examForm.name}
                onChange={(v) => setExamForm({ ...examForm, name: v })}
              />
              <LabeledField
                label="Board"
                value={examForm.board}
                onChange={(v) => setExamForm({ ...examForm, board: v })}
              />
              <div className="grid gap-1.5">
                <Label>Scheme</Label>
                <Select
                  value={examForm.scheme}
                  onValueChange={(v) => setExamForm({ ...examForm, scheme: v as ExamScheme })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SCHEMES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {examForm.scheme === 'LOCAL_BOARD' && (
                <LabeledField
                  label="Total marks"
                  type="number"
                  value={examForm.totalMarks}
                  onChange={(v) => setExamForm({ ...examForm, totalMarks: v })}
                />
              )}
            </div>
            <DialogFooter>
              <Button onClick={handleCreateExam} disabled={creating}>
                {creating ? 'Creating...' : 'Create'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-4">
        {exams.loading && <EmptyState message="Loading..." />}
        {exams.error && <EmptyState message={exams.error} />}
        {!exams.loading && !exams.error && exams.data.length === 0 && (
          <EmptyState message="No exams yet." />
        )}

        {!exams.loading && !exams.error && exams.data.length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Board</TableHead>
                <TableHead>Scheme</TableHead>
                <TableHead>Total marks</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {exams.data.map((exam) => (
                <TableRow key={exam.id}>
                  <TableCell>{exam.name}</TableCell>
                  <TableCell>{exam.board}</TableCell>
                  <TableCell>{exam.scheme}</TableCell>
                  <TableCell>{exam.totalMarks ?? '—'}</TableCell>
                  <TableCell>
                    <Button variant="outline" size="sm" onClick={() => setSelectedExam(exam)}>
                      View rank list
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {selectedExam && (
        <div className="space-y-4 rounded-lg border p-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold">
              Rank list — {selectedExam.name} ({selectedExam.board})
            </h2>
            <div className="flex items-center gap-2">
              <Dialog open={resultOpen} onOpenChange={setResultOpen}>
                <DialogTrigger render={<Button size="sm">Record Result</Button>} />
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Record Result</DialogTitle>
                  </DialogHeader>
                  <div className="grid gap-3">
                    <div className="grid gap-1.5">
                      <Label>Student</Label>
                      <StudentPicker
                        value={resultForm.studentId}
                        onChange={(studentId) => setResultForm({ ...resultForm, studentId })}
                      />
                    </div>
                    {selectedExam.scheme === 'LOCAL_BOARD' ? (
                      <LabeledField
                        label={`Marks (out of ${selectedExam.totalMarks ?? '—'})`}
                        type="number"
                        value={resultForm.marks}
                        onChange={(v) => setResultForm({ ...resultForm, marks: v })}
                      />
                    ) : (
                      <div className="grid gap-1.5">
                        <Label>Letter grade</Label>
                        <Select
                          value={resultForm.letterGrade}
                          onValueChange={(v) =>
                            setResultForm({ ...resultForm, letterGrade: v as OALevelGrade })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {O_A_LEVEL_GRADES.map((g) => (
                              <SelectItem key={g} value={g}>
                                {g}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>
                  <DialogFooter>
                    <Button onClick={handleRecordResult} disabled={recordingResult}>
                      {recordingResult ? 'Recording...' : 'Record'}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
              <Button variant="ghost" size="sm" onClick={() => setSelectedExam(null)}>
                Close
              </Button>
            </div>
          </div>

          {rankList.loading && <EmptyState message="Loading..." />}
          {rankList.error && <EmptyState message={rankList.error} />}
          {!rankList.loading && !rankList.error && rankList.data.length === 0 && (
            <EmptyState message="No results recorded yet." />
          )}

          {!rankList.loading && !rankList.error && rankList.data.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rank</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Grade</TableHead>
                  <TableHead>Score</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rankList.data.map((result, index) => (
                  <TableRow key={result.id}>
                    <TableCell>{index + 1}</TableCell>
                    <TableCell>{studentLabel(result.studentId)}</TableCell>
                    <TableCell className="font-semibold">{result.grade ?? '—'}</TableCell>
                    <TableCell>{result.score}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      )}

      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Student report</h2>
        <div className="grid gap-1.5 w-56">
          <span className="text-sm text-muted-foreground">Student</span>
          <StudentPicker value={reportStudentId} onChange={setReportStudentId} />
        </div>

        {reportStudentId && report.loading && <EmptyState message="Loading..." />}
        {reportStudentId && report.error && <EmptyState message={report.error} />}
        {reportStudentId && !report.loading && !report.error && report.data.length === 0 && (
          <EmptyState message="No results recorded for this student yet." />
        )}

        {reportStudentId && !report.loading && !report.error && report.data.length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Exam</TableHead>
                <TableHead>Board</TableHead>
                <TableHead>Grade</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {report.data.map((result) => (
                <TableRow key={result.id}>
                  <TableCell>{result.exam.name}</TableCell>
                  <TableCell>{result.exam.board}</TableCell>
                  <TableCell className="font-semibold">{result.grade ?? '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
