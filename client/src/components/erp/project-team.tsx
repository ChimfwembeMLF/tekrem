import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Trash2, UserPlus, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createRecord, deleteRecord, listRecords, updateRecord } from "@/features/records";
import { useUsers } from "@/features/users";
import { ApiError } from "@/lib/api-client";

interface Member {
  id: string;
  projectId: string;
  userId: string;
  role: string;
  allocationPct: number | null;
}

const ROLES = ["lead", "developer", "designer", "reviewer", "qa", "member"] as const;

const ROLE_LABEL: Record<string, string> = {
  lead: "Lead",
  developer: "Developer",
  designer: "Designer",
  reviewer: "Reviewer",
  qa: "QA",
  member: "Member",
};

function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}

/** The project team: list members with their roles, add people, change roles, remove. */
export function ProjectTeam({ projectId }: { projectId: string }) {
  const qc = useQueryClient();
  const membersQ = useQuery({
    queryKey: ["project-members", projectId],
    queryFn: () => listRecords<Member>("project-members", { projectId, take: 500 }),
  });
  const usersQ = useUsers({ take: 200 });

  const members = membersQ.data?.data ?? [];
  const users = usersQ.data?.data ?? [];
  const userById = new Map(users.map((u) => [u.id, u]));

  const [addUserId, setAddUserId] = useState("");
  const [addRole, setAddRole] = useState<string>("member");

  const invalidate = () => qc.invalidateQueries({ queryKey: ["project-members", projectId] });

  const add = useMutation({
    mutationFn: () =>
      createRecord("project-members", {
        projectId,
        userId: addUserId,
        role: addRole,
      }),
    onSuccess: () => {
      invalidate();
      setAddUserId("");
      setAddRole("member");
      toast.success("Member added");
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Could not add member"),
  });

  const setRole = useMutation({
    mutationFn: (v: { id: string; role: string }) =>
      updateRecord("project-members", v.id, { role: v.role }),
    onSuccess: invalidate,
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Could not update role"),
  });

  const remove = useMutation({
    mutationFn: (id: string) => deleteRecord("project-members", id),
    onSuccess: () => {
      invalidate();
      toast.success("Member removed");
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Could not remove member"),
  });

  const memberUserIds = new Set(members.map((m) => m.userId));
  const addable = users.filter((u) => !memberUserIds.has(u.id));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Users className="h-4 w-4 text-muted-foreground" />
          Team
          <Badge variant="secondary" className="ml-1 font-normal">
            {members.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Add member */}
        <div className="flex flex-wrap items-center gap-2">
          <Select value={addUserId} onValueChange={setAddUserId}>
            <SelectTrigger className="w-full sm:w-56">
              <SelectValue placeholder="Add a person…" />
            </SelectTrigger>
            <SelectContent>
              {addable.length === 0 ? (
                <div className="px-2 py-1.5 text-xs text-muted-foreground">
                  {users.length === 0 ? "No users found" : "Everyone is already on the team"}
                </div>
              ) : (
                addable.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.fullName}
                    {u.jobTitle ? ` · ${u.jobTitle}` : ""}
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
          <Select value={addRole} onValueChange={setAddRole}>
            <SelectTrigger className="w-full sm:w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ROLES.map((r) => (
                <SelectItem key={r} value={r}>
                  {ROLE_LABEL[r]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="sm" disabled={!addUserId || add.isPending} onClick={() => add.mutate()}>
            {add.isPending ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
            ) : (
              <UserPlus className="mr-1.5 h-4 w-4" />
            )}
            Add
          </Button>
        </div>

        {/* Member list */}
        {membersQ.isLoading ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-12 animate-pulse rounded-md border border-border bg-muted/40"
              />
            ))}
          </div>
        ) : members.length === 0 ? (
          <p className="rounded-md border border-dashed border-border py-6 text-center text-sm text-muted-foreground">
            No team members yet. Add someone above.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-md border border-border">
            {members.map((m) => {
              const u = userById.get(m.userId);
              const name = u?.fullName ?? "Unknown user";
              return (
                <li key={m.id} className="flex items-center gap-3 p-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    {initials(name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{name}</p>
                    {u?.jobTitle && (
                      <p className="truncate text-xs text-muted-foreground">{u.jobTitle}</p>
                    )}
                  </div>
                  {m.allocationPct != null && (
                    <Badge variant="outline" className="font-normal">
                      {m.allocationPct}%
                    </Badge>
                  )}
                  <Select
                    value={m.role}
                    onValueChange={(role) => setRole.mutate({ id: m.id, role })}
                  >
                    <SelectTrigger className="h-8 w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ROLES.map((r) => (
                        <SelectItem key={r} value={r}>
                          {ROLE_LABEL[r]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                    disabled={remove.isPending}
                    onClick={() => remove.mutate(m.id)}
                    aria-label={`Remove ${name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
