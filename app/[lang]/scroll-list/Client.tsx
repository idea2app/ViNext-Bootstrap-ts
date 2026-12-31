"use client";

import dynamic from "next/dynamic";

export default dynamic(() => import("./ScrollListExample"), { ssr: false });
