'use client';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useResourceList } from '@/hooks/use-resource-list';
import { subjectsApi } from '@/lib/api';

export function SubjectPicker({
  value,
  onChange,
  classLabel,
  placeholder = 'Select subject...',
  allowAll,
}: {
  value: string;
  onChange: (subjectId: string) => void;
  classLabel?: string;
  placeholder?: string;
  allowAll?: boolean;
}) {
  const { data } = useResourceList(() => subjectsApi.list(classLabel || undefined), [classLabel]);

  return (
    <Select value={value} onValueChange={(v) => onChange(v as string)}>
      <SelectTrigger className="w-48">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {allowAll && <SelectItem value="ALL">All subjects</SelectItem>}
        {data.map((subject) => (
          <SelectItem key={subject.id} value={subject.id}>
            {subject.name} ({subject.classLabel})
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
