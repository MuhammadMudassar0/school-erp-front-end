'use client';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useResourceList } from '@/hooks/use-resource-list';
import { studentsApi } from '@/lib/api';
import { useTenantId } from '@/lib/use-tenant-id';

export function StudentPicker({
  value,
  onChange,
  placeholder = 'Select student...',
  allowAll,
}: {
  value: string;
  onChange: (studentId: string) => void;
  placeholder?: string;
  allowAll?: boolean;
}) {
  const { tenantId } = useTenantId();
  const { data } = useResourceList(() => studentsApi.list(tenantId), [tenantId]);

  return (
    <Select value={value} onValueChange={(v) => onChange(v as string)}>
      <SelectTrigger className="w-56">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {allowAll && <SelectItem value="ALL">All students</SelectItem>}
        {data.map((student) => (
          <SelectItem key={student.id} value={student.id}>
            {student.firstName} {student.lastName} ({student.classLabel})
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
