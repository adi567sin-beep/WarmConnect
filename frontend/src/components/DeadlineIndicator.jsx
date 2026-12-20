import { Clock } from "lucide-react";

function DeadlineIndicator({ deadline }) {

  if (!deadline) {
    return null;
  }

  const date = new Date(deadline);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return (

    <div className="flex items-start gap-3 bg-orange-50 border border-orange-200 rounded-lg p-4">

      <Clock
        size={22}
        className="text-orange-600"
      />

      <div>

        <p className="font-semibold text-orange-700">
          Delivery Deadline
        </p>

        <p className="text-sm text-slate-600 mt-1">

          {date.toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short"
          })}

        </p>

      </div>

    </div>

  );
}

export default DeadlineIndicator;