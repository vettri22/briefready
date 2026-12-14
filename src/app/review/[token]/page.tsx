import { Suspense } from "react";
import { ClientReviewPortal } from "@/components/review/ClientReviewPortal";

async function ReviewPortalLoader({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <ClientReviewPortal token={token} />;
}

export default function ReviewTokenPage(props: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-slate-400">
          Loading client review portal…
        </div>
      }
    >
      <ReviewPortalLoader params={props.params} />
    </Suspense>
  );
}
