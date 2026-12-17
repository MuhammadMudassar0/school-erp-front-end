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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { useAuth } from '@/lib/auth-context';
import { ApiError, libraryApi } from '@/lib/api';
import { isStaff } from '@/lib/roles';

export default function LibraryPage() {
  const { user } = useAuth();
  const canManage = !!user && isStaff(user.role);

  const books = useResourceList(() => libraryApi.listBooks(), []);
  const checkouts = useResourceList(() => libraryApi.listCheckouts(), []);

  const [bookOpen, setBookOpen] = useState(false);
  const [bookForm, setBookForm] = useState({ title: '', author: '', isbn: '', totalCopies: '1' });
  const [submittingBook, setSubmittingBook] = useState(false);

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutForm, setCheckoutForm] = useState({ bookId: '', studentId: '', dueDate: '' });
  const [submittingCheckout, setSubmittingCheckout] = useState(false);

  async function handleCreateBook() {
    setSubmittingBook(true);
    try {
      await libraryApi.createBook({
        title: bookForm.title,
        author: bookForm.author,
        isbn: bookForm.isbn || undefined,
        totalCopies: Number(bookForm.totalCopies),
      });
      toast.success('Book added');
      setBookOpen(false);
      setBookForm({ title: '', author: '', isbn: '', totalCopies: '1' });
      books.refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to add book');
    } finally {
      setSubmittingBook(false);
    }
  }

  async function handleCheckout() {
    setSubmittingCheckout(true);
    try {
      await libraryApi.checkout(checkoutForm);
      toast.success('Book checked out');
      setCheckoutOpen(false);
      setCheckoutForm({ bookId: '', studentId: '', dueDate: '' });
      checkouts.refetch();
      books.refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to check out book');
    } finally {
      setSubmittingCheckout(false);
    }
  }

  async function handleReturn(checkoutId: string) {
    try {
      await libraryApi.returnBook(checkoutId);
      toast.success('Book returned');
      checkouts.refetch();
      books.refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to return book');
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Library</h1>
        {canManage && (
          <Dialog open={bookOpen} onOpenChange={setBookOpen}>
            <DialogTrigger render={<Button>New Book</Button>} />
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New Book</DialogTitle>
              </DialogHeader>
              <div className="grid gap-3">
                <LabeledField label="Title" value={bookForm.title} onChange={(v) => setBookForm({ ...bookForm, title: v })} />
                <LabeledField label="Author" value={bookForm.author} onChange={(v) => setBookForm({ ...bookForm, author: v })} />
                <LabeledField label="ISBN (optional)" value={bookForm.isbn} onChange={(v) => setBookForm({ ...bookForm, isbn: v })} />
                <LabeledField
                  label="Total copies"
                  type="number"
                  value={bookForm.totalCopies}
                  onChange={(v) => setBookForm({ ...bookForm, totalCopies: v })}
                />
              </div>
              <DialogFooter>
                <Button onClick={handleCreateBook} disabled={submittingBook}>
                  {submittingBook ? 'Adding...' : 'Add'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {books.loading && <EmptyState message="Loading..." />}
      {books.error && <EmptyState message={books.error} />}
      {!books.loading && !books.error && books.data.length === 0 && <EmptyState message="No books yet." />}
      {!books.loading && !books.error && books.data.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Author</TableHead>
              <TableHead>Available</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {books.data.map((book) => (
              <TableRow key={book.id}>
                <TableCell>{book.title}</TableCell>
                <TableCell>{book.author}</TableCell>
                <TableCell>
                  {book.availableCopies} / {book.totalCopies}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Checkouts</CardTitle>
          {canManage && (
            <Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen}>
              <DialogTrigger render={<Button size="sm">Check out a book</Button>} />
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Check out a book</DialogTitle>
                </DialogHeader>
                <div className="grid gap-3">
                  <div className="grid gap-1.5">
                    <span className="text-sm text-muted-foreground">Book</span>
                    <Select value={checkoutForm.bookId} onValueChange={(v) => setCheckoutForm({ ...checkoutForm, bookId: v as string })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select book..." />
                      </SelectTrigger>
                      <SelectContent>
                        {books.data.map((book) => (
                          <SelectItem key={book.id} value={book.id}>
                            {book.title} ({book.availableCopies} available)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-1.5">
                    <span className="text-sm text-muted-foreground">Student</span>
                    <StudentPicker
                      value={checkoutForm.studentId}
                      onChange={(v) => setCheckoutForm({ ...checkoutForm, studentId: v })}
                    />
                  </div>
                  <LabeledField
                    label="Due date"
                    type="date"
                    value={checkoutForm.dueDate}
                    onChange={(v) => setCheckoutForm({ ...checkoutForm, dueDate: v })}
                  />
                </div>
                <DialogFooter>
                  <Button onClick={handleCheckout} disabled={submittingCheckout}>
                    {submittingCheckout ? 'Checking out...' : 'Check out'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </CardHeader>
        <CardContent>
          {checkouts.loading && <EmptyState message="Loading..." />}
          {checkouts.error && <EmptyState message={checkouts.error} />}
          {!checkouts.loading && !checkouts.error && checkouts.data.length === 0 && (
            <EmptyState message="No checkouts yet." />
          )}
          {!checkouts.loading && !checkouts.error && checkouts.data.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Book</TableHead>
                  <TableHead>Student ID</TableHead>
                  <TableHead>Due</TableHead>
                  <TableHead>Returned</TableHead>
                  {canManage && <TableHead>Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {checkouts.data.map((checkout) => (
                  <TableRow key={checkout.id}>
                    <TableCell>{checkout.book?.title ?? checkout.bookId}</TableCell>
                    <TableCell className="font-mono text-xs">{checkout.studentId}</TableCell>
                    <TableCell>{checkout.dueDate.slice(0, 10)}</TableCell>
                    <TableCell>{checkout.returnedAt ? checkout.returnedAt.slice(0, 10) : '—'}</TableCell>
                    {canManage && (
                      <TableCell>
                        {!checkout.returnedAt && (
                          <Button size="sm" variant="outline" onClick={() => handleReturn(checkout.id)}>
                            Return
                          </Button>
                        )}
                      </TableCell>
                    )}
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
