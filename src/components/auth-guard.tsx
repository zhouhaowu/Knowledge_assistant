"use client";

import { getSession } from "@/lib/storage";
import { Session } from "@/lib/types";
import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";

const subscribe = () => () => {};

export const useRequireAuth = () => {
  const router = useRouter();
  const isClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const session: Session | null = isClient ? getSession() : null;

  useEffect(() => {
    if (isClient && !session) {
      router.replace("/login");
    }
  }, [isClient, router, session]);

  return { session, loading: !isClient };
};
