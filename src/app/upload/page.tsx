'use client';

import { Sidebar } from '@/components/ui/Sidebar';
import { CsvUpload } from '@/components/upload/CsvUpload';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';

export default function UploadPage() {
  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="p-8 max-w-4xl space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Import CSV</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Upload your trade history from any broker or spreadsheet
            </p>
          </div>
          <Card>
            <CardHeader>
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">Upload Trade File</h2>
            </CardHeader>
            <CardBody>
              <CsvUpload />
            </CardBody>
          </Card>
        </div>
      </main>
    </div>
  );
}
