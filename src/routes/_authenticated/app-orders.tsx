import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { BellRing, Check, ClipboardList, PackageCheck, Store, Truck } from "lucide-react";
import { PageHeader } from "@/components/AppLayout";
import { useProfile, useSession } from "@/hooks/useSession";
import type { Json } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/app-orders")({
  head: () => ({ meta: [{ title: "طلبات التطبيق | Rush Store" }] }),
  component: AppOrders,
});

const dateTime = new Intl.DateTimeFormat("ar-SD", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Khartoum",
});

const money = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const price = (minor: number) => `${money.format(minor / 100)} ج.س`;
type Line = { id: string; name: string; qty: number; unitPriceMinor: number };
function isLine(value: Json): value is Line {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    && typeof value.id === "string" && typeof value.name === "string"
    && typeof value.qty === "number" && typeof value.unitPriceMinor === "number";
}

const statusLabel: Record<string, string> = {
  new: "جديد",
  accepted: "المحل قبله",
  ready: "جاهز للاستلام",
  collected: "تم استلامه",
  canceled: "ملغي",
};
const nextStep: Record<string, { to: string; label: string; Icon: typeof Check }> = {
  new: { to: "accepted", label: "اقبل الطلب", Icon: Check },
  accepted: { to: "ready", label: "جعله جاهزاً", Icon: PackageCheck },
  ready: { to: "collected", label: "تم الاستلام", Icon: Store },
};
const errorText: Record<string, string> = {
  stale_state: "تغيّرت حالة الطلب. حدّث القائمة.",
  wrong_branch: "الطلب مش في فرعك.",
  not_authorised: "ما عندك صلاحية تغيير حالة الطلب.",
  not_found: "الطلب ما موجود.",
  not_staff: "ما عندك صلاحية تعيين موصل.",
  not_a_driver: "الموظف المختار ما هو موصل.",
};

function AppOrders() {
  const { user } = useSession();
  const { data: me, isLoading } = useProfile(user?.id);
  const branch = me?.profile?.branches;
  const branchId = me?.profile?.branch_id;
  const allowed = !!(user?.id && me?.isApproved && branchId);
  const queryClient = useQueryClient();
  const [permission, setPermission] = useState<NotificationPermission>(() =>
    typeof Notification === "undefined" ? "denied" : Notification.permission,
  );
  const queue = useQuery({
    queryKey: ["app-orders", user?.id, branchId],
    enabled: allowed,
    refetchInterval: 5000,
    retry: 1,
    queryFn: async ({ signal }) => {
      // Deliberately sends no branch parameter. The database authorizes each row.
      const { data, error } = await supabase
        .from("app_orders")
        .select("id, order_no, fulfillment, status, created_at, items, customer_name, customer_phone, delivery_address, note, driver_id, driver_accepted_at, delivery_lat, delivery_lon")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(50)
        .abortSignal(signal);
      if (error) throw error;
      return data;
    },
  });
  const move = useMutation({
    mutationFn: async ({ id, from, to }: { id: string; from: string; to: string }) => {
      const { data, error } = await supabase.rpc("app_staff_transition", {
        p_order: id,
        p_expected: from,
        p_next: to,
      });
      if (error) throw new Error(error.message);
      return data;
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ["app-orders"] }),
  });
  const drivers = useQuery({
    queryKey: ["branch-drivers", branchId],
    enabled: allowed,
    queryFn: async () => {
      const { data: roles, error: roleError } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("role", "driver");
      if (roleError) throw roleError;
      const ids = (roles ?? []).map((row) => row.user_id);
      if (ids.length === 0) return [] as { id: string; name: string }[];
      const { data: people, error: peopleError } = await supabase
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { BellRing, Check, ClipboardList, PackageCheck, Store, Truck } from "lucide-react";
import { PageHeader } from "@/components/AppLayout";
import { useProfile, useSession } from "@/hooks/useSession";
import type { Json } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/app-orders")({
  head: () => ({ meta: [{ title: "طلبات التطبيق | Rush Store" }] }),
  component: AppOrders,
});

const dateTime = new Intl.DateTimeFormat("ar-SD", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Khartoum",
});

const money = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const price = (minor: number) => `${money.format(minor / 100)} ج.س`;
type Line = { id: string; name: string; qty: number; unitPriceMinor: number };
function isLine(value: Json): value is Line {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    && typeof value.id === "string" && typeof value.name === "string"
    && typeof value.qty === "number" && typeof value.unitPriceMinor === "number";
}

const statusLabel: Record<string, string> = {
  new: "جديد",
  accepted: "المحل قبله",
  ready: "جاهز للاستلام",
  collected: "تم استلامه",
  canceled: "ملغي",
};
const nextStep: Record<string, { to: string; label: string; Icon: typeof Check }> = {
  new: { to: "accepted", label: "اقبل الطلب", Icon: Check },
  accepted: { to: "ready", label: "جعله جاهزاً", Icon: PackageCheck },
  ready: { to: "collected", label: "تم الاستلام", Icon: Store },
};
const errorText: Record<string, string> = {
  stale_state: "تغيّرت حالة الطلب. حدّث القائمة.",
  wrong_branch: "الطلب مش في فرعك.",
  not_authorised: "ما عندك صلاحية تغيير حالة الطلب.",
  not_found: "الطلب ما موجود.",
  not_staff: "ما عندك صلاحية تعيين موصل.",
  not_a_driver: "الموظف المختار ما هو موصل.",
};

function AppOrders() {
  const { user } = useSession();
  const { data: me, isLoading } = useProfile(user?.id);
  const branch = me?.profile?.branches;
  const branchId = me?.profile?.branch_id;
  const allowed = !!(user?.id && me?.isApproved && branchId);
  const queryClient = useQueryClient();
  const [permission, setPermission] = useState<NotificationPermission>(() =>
    typeof Notification === "undefined" ? "denied" : Notification.permission,
  );
  const queue = useQuery({
    queryKey: ["app-orders", user?.id, branchId],
    enabled: allowed,
    refetchInterval: 5000,
    retry: 1,
    queryFn: async ({ signal }) => {
      // Deliberately sends no branch parameter. The database authorizes each row.
      const { data, error } = await supabase
        .from("app_orders")
        .select("id, order_no, fulfillment, status, created_at, items, customer_name, customer_phone, delivery_address, note, driver_id, driver_accepted_at, delivery_lat, delivery_lon")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(50)
        .abortSignal(signal);
      if (error) throw error;
      return data;
    },
  });
  const move = useMutation({
    mutationFn: async ({ id, from, to }: { id: string; from: string; to: string }) => {
      const { data, error } = await supabase.rpc("app_staff_transition", {
        p_order: id,
        p_expected: from,
        p_next: to,
      });
      if (error) throw new Error(error.message);
      return data;
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ["app-orders"] }),
  });
  const drivers = useQuery({
    queryKey: ["branch-drivers", branchId],
    enabled: allowed,
    queryFn: async () => {
      const { data: roles, error: roleError } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("role", "driver");
      if (roleError) throw roleError;
      const ids = (roles ?? []).map((row) => row.user_id);
      if (ids.length === 0) return [] as { id: string; name: string }[];
      const { data: people, error: peopleError } = await supabase
        .from("profiles")
        .select("id, full_name, username, branch_id")
        .in("id", ids)
        .eq("branch_id", branchId);
      if (peopleError) throw peopleError;
      return (people ?? []).map((p) => ({ id: p.id, name: p.full_name || p.username || "موصل" }));
    },
  });
  const assign = useMutation({
    mutationFn: async ({ id, driver }: { id: string; driver: string | null }) => {
      const { data, error } = await supabase.rpc("app_staff_assign_driver", {
        p_order: id,
        p_driver: driver,
      });
      if (error) throw new Error(error.message);
      return data;
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ["app-orders"] }),
  });

  const orders = queue.data ?? [];
  const waiting = orders.filter((order) => order.status === "new").length;

  return (
    <section className="mx-auto max-w-4xl">
      <PageHeader
        title="طلبات التطبيق"
        subtitle={allowed ? branch?.name ?? "طلبات فرعك" : "طلبات الفرع المعيّن لحسابك"}
      />
      {isLoading ? (
        <p role="status" className="surface p-5 text-muted-foreground">جارٍ تحميل بيانات الموظف…</p>
      ) : !allowed ? (
        <p role="status" className="surface p-5 text-muted-foreground">
          لا يمكن عرض الطلبات قبل تعيين فرع معتمد لحسابك.
        </p>
      ) : queue.isError ? (
        <div role="alert" className="surface p-5">
          <p>تعذّر تحميل الطلبات.</p>
          <button type="button" className="mt-2 text-sm font-semibold underline" onClick={() => void queue.refetch()}>
            إعادة المحاولة
          </button>
        </div>
      ) : queue.isPending ? (
        <p role="status" className="surface p-5 text-muted-foreground">جارٍ تحميل الطلبات…</p>
      ) : !orders.length ? (
        <div className="surface p-8 text-center">
          <ClipboardList aria-hidden="true" className="mx-auto mb-3 size-6 text-muted-foreground" />
          لا توجد طلبات تطبيق لهذا الفرع.
        </div>
      ) : (
        <>
          {permission !== "granted" && (
            <div className="surface mb-4 flex flex-wrap items-center justify-between gap-3 p-4">
              <p className="text-sm text-muted-foreground">
                شغّل الإشعارات والصوت عشان تعرف بالطلب الجديد بدون ما تحدّث الصفحة.
              </p>
              <button
                type="button"
                className="rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground"
                onClick={async () => {
                  try { setPermission(await Notification.requestPermission()); } catch { /* unsupported */ }
                }}
              >
                شغّل الإشعارات
              </button>
            </div>
          )}
          {waiting > 0 && (
            <p role="status" className="mb-4 flex items-center gap-2 rounded-xl border border-primary/25 bg-secondary px-4 py-3 text-sm font-semibold text-secondary-foreground">
              <BellRing aria-hidden="true" className="size-5 shrink-0 text-primary" />
              {waiting === 1 ? "طلب واحد جديد بانتظار المراجعة" : `${waiting} طلبات جديدة بانتظار المراجعة`}
            </p>
          )}
          {move.isError && (
            <p role="alert" className="mb-4 rounded-xl border border-destructive/40 px-4 py-3 text-sm font-semibold text-destructive">
              {errorText[(move.error as Error)?.message ?? ""] ?? "ما قدرنا نغيّر حالة الطلب. جرّب تاني."}
            </p>
          )}
          {assign.isError && (
            <p role="alert" className="mb-4 rounded-xl border border-destructive/40 px-4 py-3 text-sm font-semibold text-destructive">
              {errorText[(assign.error as Error)?.message ?? ""] ?? "ما قدرنا نعيّن الموصل. جرّب تاني."}
            </p>
          )}
          <ul aria-label="طلبات الفرع" className="space-y-3">
            {orders.map((order) => {
              const delivery = order.fulfillment === "delivery";
              const Icon = delivery ? Truck : Store;
              const items = Array.isArray(order.items) ? order.items.filter(isLine) : [];
              const step = nextStep[order.status];
              const busy = move.isPending && move.variables?.id === order.id;
              const driverId = (order as { driver_id?: string | null }).driver_id ?? "";
              const acceptedAt = (order as { driver_accepted_at?: string | null }).driver_accepted_at ?? null;
              const point = (order as { delivery_lat?: number | null; delivery_lon?: number | null });
              const canAssign = delivery && (order.status === "accepted" || order.status === "ready");
              return (
                <li key={order.id} className="surface flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
                      <Icon aria-hidden="true" className="size-5" />
                    </span>
                    <div>
                      <p className="font-bold"><bdi>{order.order_no}</bdi></p>
                      <p className="text-sm text-muted-foreground">{delivery ? "توصيل" : "استلام من المحل"}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <time dateTime={order.created_at} className="text-xs text-muted-foreground">{dateTime.format(new Date(order.created_at))}</time>
                    <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold text-secondary-foreground">
                      {statusLabel[order.status] ?? order.status}
                    </span>
                    {delivery && !!driverId && (
                      <span className={`rounded-full px-3 py-1 text-xs font-bold ${acceptedAt ? "bg-primary/15 text-primary" : "bg-secondary text-secondary-foreground"}`}>
                        {acceptedAt ? "الموصل قبل" : "بانتظار قبول الموصل"}
                      </span>
                    )}
                    {canAssign && (
                      <label className="flex items-center gap-1.5 text-xs font-bold">
                        <span className="text-muted-foreground">الموصل:</span>
                        <select
                          value={driverId}
                          disabled={assign.isPending}
                          onChange={(event) => assign.mutate({ id: order.id, driver: event.target.value || null })}
                          className="rounded-lg border bg-background px-2 py-1 text-xs disabled:opacity-50"
                        >
                          <option value="">ما في موصل</option>
                          {(drivers.data ?? []).map((driver) => (
                            <option key={driver.id} value={driver.id}>{driver.name}</option>
                          ))}
                        </select>
                      </label>
                    )}
                    {step && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => move.mutate({ id: order.id, from: order.status, to: step.to })}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground disabled:opacity-50"
                      >
                        <step.Icon aria-hidden="true" className="size-4" />
                        {busy ? "جارٍ…" : step.label}
                      </button>
                    )}
                  </div>
                  {items.length > 0 && (
                    <div className="basis-full space-y-3 border-t pt-3 text-sm" dir="rtl">
                      <dl className="space-y-1 break-words" aria-label="بيانات الزبون">
                        <div className="flex flex-wrap gap-x-2"><dt className="text-muted-foreground">الزبون:</dt><dd>{order.customer_name}</dd></div>
                        <div className="flex flex-wrap gap-x-2"><dt className="text-muted-foreground">التلفون:</dt><dd><bdi dir="ltr">{order.customer_phone}</bdi></dd></div>
                        {delivery && order.delivery_address && <div className="flex flex-wrap gap-x-2"><dt className="text-muted-foreground">عنوان التوصيل:</dt><dd>{order.delivery_address}</dd></div>}
                        {delivery && typeof point.delivery_lat === "number" && typeof point.delivery_lon === "number" && (
                          <div className="flex flex-wrap gap-x-2">
                            <dt className="text-muted-foreground">النقطة:</dt>
                            <dd>
                              <a
                                href={`https://www.google.com/maps/search/?api=1&query=${point.delivery_lat},${point.delivery_lon}`}
                                target="_blank"
                                rel="noreferrer"
                                className="underline"
                              >
                                افتح في الخرائط
                              </a>
                            </dd>
                          </div>
                        )}
                        {order.note && <div className="flex flex-wrap gap-x-2"><dt className="text-muted-foreground">ملاحظة الزبون:</dt><dd>{order.note}</dd></div>}
                      </dl>
                      <ul aria-label="منتجات الطلب" className="space-y-2">
                        {items.map((item) => <li key={item.id} className="rounded-lg border px-3 py-2">
                          <p className="font-semibold">{item.name}</p>
                          <p className="text-muted-foreground">الكمية: <bdi>{item.qty}</bdi> · سعر الوحدة: <bdi>{price(item.unitPriceMinor)}</bdi></p>
                        </li>)}
                      </ul>
                      <p className="font-semibold">مجموع المنتجات: <bdi>{price(items.reduce((sum, item) => sum + item.qty * item.unitPriceMinor, 0))}</bdi></p>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-xs text-muted-foreground">آخر ٥٠ طلباً للفرع، وتتحدّث كل ٥ ثوانٍ. تغيير الحالة لا يسجّل فاتورة ولا يعدّل المخزون.</p>
        </>
      )}
    </section>
  );
}
