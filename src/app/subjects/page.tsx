'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState } from '@/components/empty-state';
import { LabeledField } from '@/components/labeled-field';
import { SubjectPicker } from '@/components/subject-picker';
import { useResourceList } from '@/hooks/use-resource-list';
import { ApiError, subjectsApi } from '@/lib/api';

export default function SubjectsPage() {
  const [classFilter, setClassFilter] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', classLabel: '' });
  const [submitting, setSubmitting] = useState(false);

  const subjects = useResourceList(() => subjectsApi.list(classFilter || undefined), [classFilter]);

  const [assignOpen, setAssignOpen] = useState(false);
  const [assignForm, setAssignForm] = useState({ teacherId: '', subjectId: '', classLabel: '', section: '' });
  const [assigning, setAssigning] = useState(false);
  const assignments = useResourceList(() => subjectsApi.listAssignments(), []);

  async function handleCreate() {
    setSubmitting(true);
    try {
      await subjectsApi.create(form);
      toast.success('Subject created');
      setOpen(false);
      setForm({ name: '', classLabel: '' });
      subjects.refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to create subject');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAssign() {
    setAssigning(true);
    try {
      await subjectsApi.assignTeacher({
        teacherId: assignForm.teacherId,
        subjectId: assignForm.subjectId,
        classLabel: assignForm.classLabel,
        section: assignForm.section || undefined,
      });
      toast.success('Teacher assigned');
      setAssignOpen(false);
      setAssignForm({ teacherId: '', subjectId: '', classLabel: '', section: '' });
      assignments.refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to assign teacher');
    } finally {
      setAssigning(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Subjects</h1>
        <div className="flex items-center gap-2">
          <Input
            placeholder="Filter by class"
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="h-9 w-40"
          />
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger render={<Button>New Subject</Button>} />
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New Subject</DialogTitle>
              </DialogHeader>
              <div className="grid gap-3">
                <LabeledField label="Name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
                <LabeledField
                  label="Class"
                  value={form.classLabel}
                  onChange={(v) => setForm({ ...form, classLabel: v })}
                />
              </div>
              <DialogFooter>
                <Button onClick={handleCreate} disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {subjects.loading && <EmptyState message="Loading..." />}
      {subjects.error && <EmptyState message={subjects.error} />}
      {!subjects.loading && !subjects.error && subjects.data.length === 0 && (
        <EmptyState message="No subjects yet." />
      )}
      {!subjects.loading && !subjects.error && subjects.data.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Class</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {subjects.data.map((subject) => (
              <TableRow key={subject.id}>
                <TableCell>{subject.name}</TableCell>
                <TableCell>{subject.classLabel}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Teacher assignments</CardTitle>
          <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
            <DialogTrigger render={<Button size="sm">Assign teacher</Button>} />
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Assign teacher to subject/class</DialogTitle>
              </DialogHeader>
              <div className="grid gap-3">
                <LabeledField
                  label="Teacher user ID"
                  value={assignForm.teacherId}
                  onChange={(v) => setAssignForm({ ...assignForm, teacherId: v })}
                />
                <div className="grid gap-1.5">
                  <span className="text-sm text-muted-foreground">Subject</span>
                  <SubjectPicker
                    value={assignForm.subjectId}
                    onChange={(v) => setAssignForm({ ...assignForm, subjectId: v })}
                  />
                </div>
                <LabeledField
                  label="Class"
                  value={assignForm.classLabel}
                  onChange={(v) => setAssignForm({ ...assignForm, classLabel: v })}
                />
                <LabeledField
                  label="Section (optional)"
                  value={assignForm.section}
                  onChange={(v) => setAssignForm({ ...assignForm, section: v })}
                />
              </div>
              <DialogFooter>
                <Button onClick={handleAssign} disabled={assigning}>
                  {assigning ? 'Assigning...' : 'Assign'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          {assignments.loading && <EmptyState message="Loading..." />}
          {assignments.error && <EmptyState message={assignments.error} />}
          {!assignments.loading && !assignments.error && assignments.data.length === 0 && (
            <EmptyState message="No teacher assignments yet." />
          )}
          {!assignments.loading && !assignments.error && assignments.data.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Teacher ID</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Section</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {assignments.data.map((assignment) => (
                  <TableRow key={assignment.id}>
                    <TableCell className="font-mono text-xs">{assignment.teacherId}</TableCell>
                    <TableCell>{assignment.subject.name}</TableCell>
                    <TableCell>{assignment.classLabel}</TableCell>
                    <TableCell>{assignment.section ?? '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
