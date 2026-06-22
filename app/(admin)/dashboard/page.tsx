"use client";

import Link from "next/link";
import { Users, Layers, UserPlus, BookOpen, Plus, ChevronRight, Upload } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useDashboard } from "@/hooks/use-dashboard";

function StatCard({
  title,
  value,
  description,
  Icon,
  href,
}: {
  title: string;
  value: number | string;
  description?: string;
  Icon: React.ComponentType<{ className?: string }>;
  href?: string;
}) {
  const Content = (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {description ? (
          <p className="text-xs text-muted-foreground">{description}</p>
        ) : null}
      </CardContent>
    </Card>
  );
  return href ? <Link href={href}>{Content}</Link> : Content;
}

export default function DashboardPage() {
  const { data, isLoading, isError } = useDashboard();

  const maxCount = data?.students_by_age_group?.reduce((m, x) => Math.max(m, x.count), 0) ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">Ringkasan data lembaga les Anda</p>
      </div>

      {isError ? (
        <Card>
          <CardContent className="p-6 text-center text-destructive">
            Gagal memuat data dashboard. Pastikan Anda sudah login dan backend berjalan.
          </CardContent>
        </Card>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16 mb-2" />
                <Skeleton className="h-3 w-32" />
              </CardContent>
            </Card>
          ))
        ) : (
          <>
            <StatCard
              title="Total Age Groups"
              value={data?.total_age_groups ?? 0}
              Icon={Users}
              href="/age-groups"
            />
            <StatCard
              title="Total Levels"
              value={data?.total_levels ?? 0}
              Icon={Layers}
              href="/age-groups"
            />
            <StatCard
              title="Total Siswa"
              value={data?.total_students ?? 0}
              Icon={UserPlus}
              href="/students"
            />
            <StatCard
              title="Siswa Aktif"
              value={data?.active_students ?? 0}
              description={`${data?.inactive_students ?? 0} tidak aktif`}
              Icon={UserPlus}
              href="/students"
            />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Siswa per Age Group</CardTitle>
            <CardDescription>Distribusi siswa berdasarkan kelompok usia</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-6 w-full" />
                ))}
              </div>
            ) : data?.students_by_age_group && data.students_by_age_group.length > 0 ? (
              <div className="space-y-3">
                {data.students_by_age_group.map((row) => {
                  const pct = maxCount > 0 ? (row.count / maxCount) * 100 : 0;
                  return (
                    <div key={row.age_group_id} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="font-medium">{row.name}</span>
                        <span className="text-muted-foreground">{row.count} siswa</span>
                      </div>
                      <div className="h-2 rounded-full bg-secondary overflow-hidden">
                        <div
                          className="h-full bg-primary"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Belum ada data.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Links</CardTitle>
            <CardDescription>Aksi cepat</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button asChild className="w-full justify-between">
              <Link href="/students/new">
                <span className="flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  Tambah Anak Baru
                </span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full justify-between">
              <Link href="/materials">
                <span className="flex items-center gap-2">
                  <Upload className="h-4 w-4" />
                  Tambah Materi Baru
                </span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full justify-between">
              <Link href="/age-groups">
                <span className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4" />
                  Kelola Age Groups
                </span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full justify-between">
              <Link href="/students">
                <span className="flex items-center gap-2">
                  <UserPlus className="h-4 w-4" />
                  Lihat Daftar Siswa
                </span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
