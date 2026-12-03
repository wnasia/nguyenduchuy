import SubmitForm from "@/components/submit/SubmitForm";
import { usePageMeta } from "@/hooks/usePageMeta";
import ProtectedRoute from "@/components/ProtectedRoute";
import { useSearchParams } from "react-router-dom";

const Submit = () => {
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');

usePageMeta({
    title: "Gửi câu chuyện - Huy's",
    description: "Viết và gửi câu chuyện của bạn lên Huy's.",
    path: "/submit",
    noindex: true,
  });

  return (
    <ProtectedRoute>
      <div className="min-h-screen py-8 px-4">
        <div className="max-w-4xl mx-auto">
          <SubmitForm editId={editId || undefined} />
        </div>
      </div>
    </ProtectedRoute>
  );
};

export default Submit;
