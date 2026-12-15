"use client";
// The old address of the player. Lessons now play on /watch/<lesson>; an old link such as
// /lessons#01_earth_in_the_solar_system/psl is sent there.
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function OldLessons() {
  const router = useRouter();
  useEffect(() => {
    const [folder, version] = decodeURIComponent(window.location.hash.slice(1)).split("/");
    if (!folder) { router.replace("/home"); return; }
    router.replace(`/watch/${folder}${version && version !== "psl" ? `?v=${version}` : ""}`);
  }, [router]);
  return <div className="hub-wait" />;
}
