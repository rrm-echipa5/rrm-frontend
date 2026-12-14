import { Button, Group } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconFileSpreadsheet, IconFileTypePdf } from '@tabler/icons-react';
import { useMutation } from '@tanstack/react-query';

import type { ApiError } from '../../api/client';
import type { ReportExportFormat } from '../../api/types';
import type { ReportPeriod } from './reportPeriod';
import {
  exportReport,
  type ReportFilters,
  type ReportKind,
  saveDownloadedFile,
} from './reportsApi';

interface ExportButtonsProps {
  kind: ReportKind;
  period: ReportPeriod;
  filters?: ReportFilters;
}

/** Butoanele „Export Excel” și „Export PDF”, pentru perioada și filtrele afișate (KAN-222). */
export function ExportButtons({ kind, period, filters }: ExportButtonsProps): React.JSX.Element {
  const download = useMutation({
    mutationFn: async (format: ReportExportFormat) => {
      saveDownloadedFile(await exportReport(kind, format, period, filters));
    },
    onError: (error: ApiError) => {
      notifications.show({ color: 'red', title: 'Exportul nu a reușit', message: error.message });
    },
  });
  const pending = (format: ReportExportFormat): boolean =>
    download.isPending && download.variables === format;

  return (
    <Group gap="xs">
      <Button
        variant="default"
        size="xs"
        leftSection={<IconFileSpreadsheet size={16} />}
        loading={pending('xlsx')}
        disabled={download.isPending}
        onClick={() => {
          download.mutate('xlsx');
        }}
        data-cy={`${kind}-export-xlsx`}
      >
        Export Excel
      </Button>
      <Button
        variant="default"
        size="xs"
        leftSection={<IconFileTypePdf size={16} />}
        loading={pending('pdf')}
        disabled={download.isPending}
        onClick={() => {
          download.mutate('pdf');
        }}
        data-cy={`${kind}-export-pdf`}
      >
        Export PDF
      </Button>
    </Group>
  );
}
