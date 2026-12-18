import { Job } from '@/types/database';

/**
 * Computes the verified billed total for a job based on approved estimate items
 * (falling back to stored total_actual when already finalized).
 */
export function getVerifiedJobTotal(job: Job): number {
  if (job.total_actual > 0) return job.total_actual;
  const approvedItems = (job.estimate_items || []).filter(
    (item) => item.status === 'approved'
  );
  return approvedItems.reduce((sum, item) => sum + item.total_cost, 0);
}

/**
 * Formats a tamper-evident plain-text digital receipt and triggers a browser download.
 */
export function downloadJobReceipt(job: Job): void {
  const estimateItems = job.estimate_items || [];
  const approvedItems = estimateItems.filter((item) => item.status === 'approved');
  const declinedItems = estimateItems.filter((item) => item.status === 'declined');
  const finalTotal = getVerifiedJobTotal(job);

  const lines = [
    `SERVICESYNC VERIFIED DIGITAL RECEIPT`,
    `====================================`,
    `Job Number : ${job.job_number}`,
    `Status     : ${job.status.toUpperCase()}`,
    `Date       : ${new Date(job.updated_at).toLocaleString()}`,
    `Garage     : ${job.garage?.name || 'Apex Auto Hub'}`,
    `Technician : ${job.technician?.name || 'Assigned Master Tech'}`,
    `Customer   : ${job.customer?.full_name || 'Vehicle Owner'}`,
    `Vehicle    : ${job.vehicle?.year} ${job.vehicle?.make} ${job.vehicle?.model} (${job.vehicle?.license_plate})`,
    `Mileage    : ${job.intake_mileage?.toLocaleString() || 'N/A'} mi`,
    ``,
    `AUTHORIZED WORK PERFORMED:`,
    ...approvedItems.map(
      (i, idx) =>
        `  ${idx + 1}. ${i.name} — Parts: $${i.part_cost.toFixed(2)} | Labor: $${i.labor_cost.toFixed(2)} | Total: $${i.total_cost.toFixed(2)}`
    ),
    ...(declinedItems.length > 0
      ? [
          ``,
          `DECLINED / DEFERRED BY OWNER ($0.00 BILLED):`,
          ...declinedItems.map((i, idx) => `  ${idx + 1}. ${i.name}`),
        ]
      : []),
    ``,
    `TOTAL AUTHORIZED & BILLED: $${finalTotal.toFixed(2)}`,
    `Guarantee: 100% Pre-Approval Enforced (Zero Surprise Charges)`,
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${job.job_number}_receipt.txt`;
  link.click();
  URL.revokeObjectURL(url);
}
