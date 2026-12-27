"use client";

import React, { useMemo } from "react";
import { BookOpen, Briefcase, DollarSign, Users } from "lucide-react";
import Header from "@/components/Header";
import Loading from "@/components/Loading";
import StatCard from "@/components/StatCard";
import Sparkline from "@/components/Sparkline";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/utils";
import {
  useGetAdminMetricsQuery,
  useListUsersQuery,
  useListCoursesQuery,
  useListBootcampsQuery,
  useGetTransactionsQuery,
} from "@/state/api";

function statusVariant(status?: string): "default" | "secondary" | "destructive" {
  if (status === "Completed") return "default";
  if (status === "Pending" || status === "AwaitingVerification") return "secondary";
  return "destructive";
}

const TrendTile = ({
  label,
  value,
  points,
}: {
  label: string;
  value: string | number;
  points: number[];
}) => (
  <div className="flex items-center justify-between rounded-xl border border-customgreys-darkGrey bg-customgreys-secondarybg p-5">
    <div>
      <p className="text-2xl font-semibold text-white-100">{value}</p>
      <p className="mt-1 text-xs uppercase tracking-wide text-customgreys-dirtyGrey">{label}</p>
    </div>
    <Sparkline points={points} />
  </div>
);

const AdminDashboard = () => {
  // Small limit — all we need from this call is the `total` count.
  const { data: usersPage, isLoading: isLoadingUsers } = useListUsersQuery({ limit: 1 });
  const { data: allCourses, isLoading: isLoadingCourses } = useListCoursesQuery({ category: "all" });
  const { data: allBootcamps, isLoading: isLoadingBootcamps } = useListBootcampsQuery({ type: "all" });
  const { data: metrics, isLoading: isLoadingMetrics } = useGetAdminMetricsQuery();
  // Admin-only: an empty userId means "every transaction" on the backend.
  const { data: allTransactions, isLoading: isLoadingTransactions } = useGetTransactionsQuery("");

  const recentTransactions = useMemo(
    () =>
      [...(allTransactions || [])]
        .sort((a: any, b: any) => new Date(b.dateTime || 0).getTime() - new Date(a.dateTime || 0).getTime())
        .slice(0, 8),
    [allTransactions]
  );

  const isLoading =
    isLoadingUsers || isLoadingCourses || isLoadingBootcamps || isLoadingMetrics || isLoadingTransactions;

  if (isLoading) return <Loading />;

  const revenuePoints = (metrics?.revenue.byDay || []).map((d) => d.amount);
  const signupPoints = (metrics?.signups.byDay || []).map((d) => d.count);
  const enrollmentPoints = (metrics?.courseEnrollments.byDay || []).map((d) => d.count);

  return (
    <div>
      <Header title="Admin Dashboard" subtitle="Platform-wide metrics and activity" />

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Users" value={usersPage?.total ?? 0} icon={Users} accent="bg-blue-500" />
        <StatCard label="Courses" value={allCourses?.length ?? 0} icon={BookOpen} accent="bg-violet-500" />
        <StatCard label="Bootcamps" value={allBootcamps?.length ?? 0} icon={Briefcase} accent="bg-emerald-500" />
        <StatCard
          label="Total Revenue"
          value={formatPrice(metrics?.revenue.total ?? 0)}
          icon={DollarSign}
          accent="bg-amber-500"
        />
      </div>

      <div className="mt-8">
        <h2 className="mb-3 text-lg font-semibold text-white-100">Last 30 days</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <TrendTile label="Revenue" value={formatPrice(metrics?.revenue.total ?? 0)} points={revenuePoints} />
          <TrendTile
            label="New signups"
            value={signupPoints.reduce((sum, n) => sum + n, 0)}
            points={signupPoints}
          />
          <TrendTile
            label="Course enrollments"
            value={enrollmentPoints.reduce((sum, n) => sum + n, 0)}
            points={enrollmentPoints}
          />
        </div>
      </div>

      <div className="mt-8">
        <h2 className="mb-3 text-lg font-semibold text-white-100">Recent transactions</h2>
        {recentTransactions.length === 0 ? (
          <p className="text-sm text-customgreys-dirtyGrey">No transactions yet.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Purchase</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentTransactions.map((tx: any) => (
                <TableRow key={tx._id}>
                  <TableCell className="text-white-50">
                    {tx.user?.firstName || tx.user?.lastName
                      ? `${tx.user?.firstName || ""} ${tx.user?.lastName || ""}`.trim()
                      : tx.user?.email || tx.userId}
                  </TableCell>
                  <TableCell className="text-white-50">{tx.purchaseTitle || "—"}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant(tx.status)}>{tx.status}</Badge>
                  </TableCell>
                  <TableCell className="text-white-50">{formatPrice(tx.amount)}</TableCell>
                  <TableCell className="text-customgreys-dirtyGrey">
                    {tx.dateTime ? new Date(tx.dateTime).toLocaleDateString() : "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
