import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    // Test Prisma connection by counting projects
    const projectCount = await prisma.projects.count();
    const featureCount = await prisma.features.count();
    const taskCount = await prisma.tasks.count();
    const prdCount = await prisma.prds.count();

    return NextResponse.json({
      status: "ok",
      prisma: "connected",
      counts: {
        projects: projectCount,
        features: featureCount,
        tasks: taskCount,
        prds: prdCount,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        prisma: "disconnected",
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
