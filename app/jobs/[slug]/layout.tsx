import type { Metadata } from "next";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://jalurtumbuh.id";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  try {
    const res = await fetch(`${API_BASE}/recruitments/${slug}`, {
      cache: "no-store",
    });

    if (!res.ok) throw new Error("Not found");
    const json = await res.json();
    const job = json.data;

    const title = `${job.title} - ${job.company_name} | Jalurtumbuh Jobs`;
    const location = job.regency_name
      ? `${job.regency_name}, ${job.province_name}`
      : job.province_name || "Indonesia";
    const description = `Lowongan ${job.employment_type_name || ""} di ${job.company_name} (${location}). Lamar sekarang melalui Jalurtumbuh Jobs.`;
    const ogImage = `${SITE_URL}/images/Logo%20Jalur%20Tumbuh.jpeg`;

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        url: `${SITE_URL}/jobs/${slug}`,
        siteName: "Jalurtumbuh Jobs",
        type: "website",
        images: [
          {
            url: ogImage,
            width: 1200,
            height: 630,
            alt: "Jalurtumbuh Jobs",
          },
        ],
      },
    };
  } catch {
    return {
      title: "Lowongan Kerja | Jalurtumbuh Jobs",
      description:
        "Temukan lowongan kerja terbaru dari perusahaan terverifikasi di Jalurtumbuh Jobs.",
      openGraph: {
        images: [`${SITE_URL}/images/Logo%20Jalur%20Tumbuh.jpeg`],
      },
    };
  }
}

export default function JobDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}