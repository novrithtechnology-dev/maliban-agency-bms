const months = [
  "Jan", "Feb", "Mar", "Apr",
  "May", "Jun", "Jul", "Aug",
  "Sep", "Oct", "Nov", "Dec",
];

const points = [
  95, 120, 105, 145, 130, 170,
  155, 205, 65, 100, 90, 135,
];

export default function SalesChart() {
  const chartPoints = points
    .map((value, index) => {
      const x = 24 + index * 57;
      const y = 180 - value * 0.65;

      return `${x},${y}`;
    })
    .join(" ");

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-gray-900">
            Sales Overview
          </h3>

          <p className="mt-1 text-xs text-gray-400">
            Monthly revenue performance
          </p>
        </div>

        <select className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-xs text-gray-600 outline-none">
          <option>This year</option>
          <option>Last year</option>
        </select>
      </div>

      <div className="w-full overflow-hidden">
        <svg
          viewBox="0 0 680 220"
          className="h-[220px] w-full"
          preserveAspectRatio="none"
        >
          {[50, 100, 150, 200].map((y) => (
            <line
              key={y}
              x1="20"
              y1={y}
              x2="660"
              y2={y}
              stroke="#e5e7eb"
              strokeWidth="1"
            />
          ))}

          <polyline
            points={chartPoints}
            fill="none"
            stroke="#4f46e5"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div className="mt-2 flex justify-between text-[10px] text-gray-400">
        {months.map((month) => (
          <span key={month}>{month}</span>
        ))}
      </div>
    </div>
  );
}