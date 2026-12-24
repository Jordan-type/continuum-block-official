"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { useGetTransactionByIdQuery } from "@/state/api";

interface InvoiceDetailDialogProps {
  transactionId: string | null;
  courseTitle?: string;
  onOpenChange: (open: boolean) => void;
}

export function InvoiceDetailDialog({
  transactionId,
  courseTitle,
  onOpenChange,
}: InvoiceDetailDialogProps) {
  const { data: transaction, isLoading } = useGetTransactionByIdQuery(
    transactionId ?? "",
    { skip: !transactionId }
  );

  const handleDownload = () => {
    window.print();
  };

  return (
    <Dialog open={!!transactionId} onOpenChange={onOpenChange}>
      <DialogContent className="print:text-black">
        <DialogHeader>
          <DialogTitle>Invoice</DialogTitle>
        </DialogHeader>

        {isLoading || !transaction ? (
          <p className="text-sm text-customgreys-dirtyGrey">Loading invoice...</p>
        ) : (
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-customgreys-dirtyGrey">Invoice ID</span>
              <span className="font-medium text-white-100">
                #{transaction._id.slice(-10)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-customgreys-dirtyGrey">Course / Bootcamp</span>
              <span className="font-medium text-white-100">
                {courseTitle || "Unknown"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-customgreys-dirtyGrey">Date</span>
              <span className="text-white-100">
                {new Date(transaction.dateTime).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-customgreys-dirtyGrey">Payment Method</span>
              <span className="text-white-100">{transaction.paymentProvider}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-customgreys-dirtyGrey">Reference</span>
              <span className="text-white-100">
                {transaction.paymentReference || "-"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-customgreys-dirtyGrey">Status</span>
              <span
                className={`rounded px-2 py-0.5 text-xs ${
                  transaction.status === "Completed"
                    ? "bg-green-500/20 text-green-400"
                    : "bg-red-500/20 text-red-400"
                }`}
              >
                {transaction.status}
              </span>
            </div>
            <div className="flex justify-between border-t border-customgreys-darkGrey pt-3 text-base">
              <span className="font-semibold text-white-100">Amount</span>
              <span className="font-semibold text-white-100">
                {formatPrice(transaction.amount)}
              </span>
            </div>

            <Button onClick={handleDownload} className="mt-2 w-full gap-2">
              <Download className="size-4" />
              Download / Print
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
