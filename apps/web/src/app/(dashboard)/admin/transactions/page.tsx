"use client";

import React, { useMemo, useState } from "react";
import Header from "@/components/Header";
import Loading from "@/components/Loading";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPrice } from "@/lib/utils";
import { useGetTransactionsQuery } from "@/state/api";

function statusVariant(status?: string): "default" | "secondary" | "destructive" {
  if (status === "Completed") return "default";
  if (status === "Pending" || status === "AwaitingVerification") return "secondary";
  return "destructive";
}

const AdminTransactions = () => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  // Admin-only: an empty userId means "every transaction" on the backend.
  const { data: transactions, isLoading } = useGetTransactionsQuery("");

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return ((transactions || []) as any[]).filter((tx) => {
      const matchesStatus = statusFilter === "all" || tx.status === statusFilter;
      const matchesType = typeFilter === "all" || tx.purchaseType === typeFilter;
      const name = `${tx.user?.firstName ?? ""} ${tx.user?.lastName ?? ""}`.toLowerCase();
      const matchesSearch =
        !q ||
        name.includes(q) ||
        tx.user?.email?.toLowerCase().includes(q) ||
        tx.purchaseTitle?.toLowerCase().includes(q) ||
        tx.userId?.toLowerCase().includes(q);
      return matchesStatus && matchesType && matchesSearch;
    });
  }, [transactions, search, statusFilter, typeFilter]);

  const sorted = useMemo(
    () => [...filtered].sort((a, b) => new Date(b.dateTime || 0).getTime() - new Date(a.dateTime || 0).getTime()),
    [filtered]
  );

  return (
    <div>
      <Header title="Transactions" subtitle={`${transactions?.length ?? 0} payments across the platform`} />

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Input
          placeholder="Search by user, email, or purchase..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="Course">Course</SelectItem>
            <SelectItem value="Bootcamp">Bootcamp</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="Completed">Completed</SelectItem>
            <SelectItem value="Pending">Pending</SelectItem>
            <SelectItem value="AwaitingVerification">Awaiting Verification</SelectItem>
            <SelectItem value="Failed">Failed</SelectItem>
            <SelectItem value="Refunded">Refunded</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="mt-4">
        {isLoading ? (
          <Loading />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Purchase</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sorted.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-customgreys-dirtyGrey">
                    No transactions found
                  </TableCell>
                </TableRow>
              ) : (
                sorted.map((tx) => (
                  <TableRow key={tx._id}>
                    <TableCell>
                      <div>
                        <p className="text-sm font-medium text-white-100">
                          {tx.user?.firstName || tx.user?.lastName
                            ? `${tx.user?.firstName ?? ""} ${tx.user?.lastName ?? ""}`.trim()
                            : tx.userId}
                        </p>
                        {tx.user?.email && (
                          <p className="text-xs text-customgreys-dirtyGrey">{tx.user.email}</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-white-50">{tx.purchaseTitle ?? "—"}</TableCell>
                    <TableCell className="text-customgreys-dirtyGrey">{tx.purchaseType ?? "—"}</TableCell>
                    <TableCell className="text-customgreys-dirtyGrey">{tx.paymentProvider}</TableCell>
                    <TableCell className="text-white-50">
                      {tx.paymentProvider === "Free" ? "Free" : formatPrice(tx.amount ?? 0)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(tx.status)}>{tx.status}</Badge>
                    </TableCell>
                    <TableCell className="text-customgreys-dirtyGrey">
                      {tx.dateTime ? new Date(tx.dateTime).toLocaleDateString() : "—"}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
};

export default AdminTransactions;
