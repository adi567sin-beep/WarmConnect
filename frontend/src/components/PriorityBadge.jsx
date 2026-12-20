import { getPriorityLevel } from "../utils/priorityScore";

function PriorityBadge({ score }) {

  const level = getPriorityLevel(score);

  const colors = {
    High: "bg-red-100 text-red-700",
    Medium: "bg-yellow-100 text-yellow-700",
    Low: "bg-green-100 text-green-700"
  };

  return (

    <div className={`rounded-lg px-4 py-3 ${colors[level]}`}>

      <p className="text-sm font-medium">
        {level} Priority
      </p>

      <h3 className="text-2xl font-bold">
        {score}/100
      </h3>

    </div>

  );
}

export default PriorityBadge;