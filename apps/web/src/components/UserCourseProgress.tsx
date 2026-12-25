"use client";

import { Button } from "@/components/ui/button";
import { useUser } from "@clerk/nextjs";
import React, { useState, useMemo } from "react";
import Image from "next/image";
import { Trophy, Gem, Clock } from "lucide-react";
import { truncateUserId } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useGetLearningLeaderboardQuery } from "@/state/api";

const UserProgressDashboard = () => {
  const { user, isLoaded } = useUser();
  const [timePeriod, setTimePeriod] = useState<"daily" | "monthly">("daily");

  const { data: leaderboardDataApi = [], isLoading: isLoadingLeaderboard, isError: isErrorLeaderboard } =
    useGetLearningLeaderboardQuery(user?.id ?? "");

  const userRank = useMemo(() => {
    if (!leaderboardDataApi?.length || !user?.id) return null;
    return leaderboardDataApi.find((entry: LeaderboardEntry) => entry.userId === user.id)?.rank ?? null;
  }, [leaderboardDataApi, user]);

  const userPoints = useMemo(() => {
    if (!leaderboardDataApi?.length || !user?.id) return 0;
    return leaderboardDataApi.find((entry: LeaderboardEntry) => entry.userId === user.id)?.totalPoints || 0;
  }, [leaderboardDataApi, user]);

  const totalUsers = leaderboardDataApi.length;
  const topUsers = useMemo(() => leaderboardDataApi.slice(0, 3), [leaderboardDataApi]);

  if (!isLoaded) return <p className="text-customgreys-dirtyGrey">Loading user data...</p>;
  if (!user) return <p className="text-customgreys-dirtyGrey">Please sign in to view your progress.</p>;
  if (isLoadingLeaderboard) return <p className="text-customgreys-dirtyGrey">Loading leaderboard...</p>;
  if (isErrorLeaderboard) return <p className="text-customgreys-dirtyGrey">Error loading leaderboard.</p>;

  return (
    <div className="progress-dashboard">
      {/* Time Period Toggle */}
      <div className="mb-6 flex justify-center gap-2">
        <Button
          variant={timePeriod === "daily" ? "default" : "outline"}
          onClick={() => setTimePeriod("daily")}
        >
          Daily
        </Button>
        <Button
          variant={timePeriod === "monthly" ? "default" : "outline"}
          onClick={() => setTimePeriod("monthly")}
        >
          Monthly
        </Button>
      </div>

      {/* Top 3 Users */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {topUsers.map((topUser: TopUser) => (
          <Card key={topUser.rank}>
            <CardContent className="flex flex-col items-center space-y-2 p-4 text-center">
              <Image
                src="/placeholder.png"
                alt={topUser.userId}
                width={100}
                height={100}
                className="mx-auto mb-2 rounded-lg"
                onError={(e) => (e.currentTarget.src = "/placeholder.png")}
              />
              <h3 className="text-lg font-semibold text-white-100">
                {truncateUserId(topUser.userId)}
              </h3>
              <p className="flex items-center justify-center gap-1 text-amber-400">
                <Trophy className="size-4" /> Earn {topUser.totalPoints} points
              </p>
              <p className="flex items-center justify-center gap-1 text-primary-400">
                <Gem className="size-4" /> {topUser.totalPrize} Prize
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Timer */}
      {timePeriod === "daily" && (
        <div className="mb-6 mt-4 flex justify-center">
          <p className="flex items-center gap-1 text-sm text-customgreys-dirtyGrey">
            <Clock className="size-4" /> Ends in 00d 00h 43m 15s
          </p>
        </div>
      )}

      {/* User Summary */}
      <div className="mx-auto mt-6 max-w-3xl rounded-lg border border-customgreys-darkGrey bg-customgreys-secondarybg p-4 text-center">
        <p className="flex items-center justify-center gap-1 text-customgreys-dirtyGrey">
          You earned
          <span className="inline-flex items-center gap-1 text-primary-400">
            <Gem className="size-4" /> {userPoints}
          </span>
          points today and are ranked {userRank !== null ? userRank : "—"} out of {totalUsers} users
        </p>
      </div>

      {/* Leaderboard Table */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="text-center text-white-100">Leaderboard</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Rank</TableHead>
                <TableHead>User ID</TableHead>
                <TableHead>Courses</TableHead>
                <TableHead>Points</TableHead>
                <TableHead>Prize</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leaderboardDataApi.map((entry: LeaderboardEntry) => (
                <TableRow key={entry.userId}>
                  <TableCell className="flex items-center gap-1 text-amber-400">
                    <Trophy className="size-4" /> {entry.rank}
                  </TableCell>
                  <TableCell className="text-white-50">{truncateUserId(entry.userId)}</TableCell>
                  <TableCell className="text-white-50">{entry.courseCount}</TableCell>
                  <TableCell className="text-white-50">{entry.totalPoints}</TableCell>
                  <TableCell className="text-primary-400">{entry.totalPrize}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default UserProgressDashboard;
