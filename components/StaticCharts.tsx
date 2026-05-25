import React from 'react';

interface PieChartData {
    name: string;
    value: number;
}

interface StaticPieChartProps {
    data: PieChartData[];
    colors: string[];
    centerText: string;
    width?: number;
    height?: number;
}

export const StaticPieChart: React.FC<StaticPieChartProps> = ({
    data,
    colors,
    centerText,
    width = 300,
    height = 200
}) => {
    const total = data.reduce((sum, item) => sum + item.value, 0);
    const cx = width / 2;
    const cy = height / 2 - 10;
    const outerRadius = 55;
    const innerRadius = 35;

    let currentAngle = -90;
    const paths: JSX.Element[] = [];

    data.forEach((item, index) => {
        const percentage = (item.value / total) * 100;
        const angle = (percentage / 100) * 360;

        const startAngle = currentAngle * (Math.PI / 180);
        const endAngle = (currentAngle + angle) * (Math.PI / 180);

        const x1 = cx + outerRadius * Math.cos(startAngle);
        const y1 = cy + outerRadius * Math.sin(startAngle);
        const x2 = cx + outerRadius * Math.cos(endAngle);
        const y2 = cy + outerRadius * Math.sin(endAngle);

        const x3 = cx + innerRadius * Math.cos(endAngle);
        const y3 = cy + innerRadius * Math.sin(endAngle);
        const x4 = cx + innerRadius * Math.cos(startAngle);
        const y4 = cy + innerRadius * Math.sin(startAngle);

        const largeArc = angle > 180 ? 1 : 0;

        const pathData = [
            `M ${x1} ${y1}`,
            `A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${x2} ${y2}`,
            `L ${x3} ${y3}`,
            `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${x4} ${y4}`,
            'Z'
        ].join(' ');

        paths.push(
            <path
                key={`slice-${index}`}
                d={pathData}
                fill={colors[index]}
                stroke="white"
                strokeWidth="2"
            />
        );

        currentAngle += angle;
    });

    return (
        <svg width={width} height={height} style={{ display: 'block', margin: '0 auto' }}>
            {paths}
            <text
                x={cx}
                y={cy}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize="20"
                fontWeight="bold"
                fill="#10b981"
            >
                {centerText}
            </text>
            <g transform={`translate(${width / 2}, ${height - 25})`}>
                {data.map((item, index) => (
                    <g key={`legend-${index}`} transform={`translate(${(index - data.length / 2 + 0.5) * 100}, 0)`}>
                        <rect x="-8" y="-8" width="16" height="16" fill={colors[index]} />
                        <text x="12" y="4" fontSize="10" fill="#333">{item.name}</text>
                    </g>
                ))}
            </g>
        </svg>
    );
};

interface LineChartData {
    [key: string]: string | number;
}

interface LineChartLine {
    dataKey: string;
    name: string;
    color: string;
}

interface StaticLineChartProps {
    data: LineChartData[];
    lines: LineChartLine[];
    xAxisKey: string;
    yAxisLabel: string;
    width?: number;
    height?: number;
}

export const StaticLineChart: React.FC<StaticLineChartProps> = ({
    data,
    lines,
    xAxisKey,
    yAxisLabel,
    width = 700,
    height = 300
}) => {
    const margin = { top: 20, right: 30, bottom: 40, left: 60 };
    const chartWidth = width - margin.left - margin.right;
    const chartHeight = height - margin.top - margin.bottom;

    // Find min and max values
    let maxY = -Infinity;
    let minY = Infinity;
    lines.forEach(line => {
        data.forEach(point => {
            const value = Number(point[line.dataKey]);
            if (value > maxY) maxY = value;
            if (value < minY) minY = value;
        });
    });

    // Add padding to the range
    const yRange = maxY - minY;
    const padding = yRange * 0.1;
    maxY += padding;
    minY -= padding;

    const yScale = chartHeight / (maxY - minY);
    const xScale = chartWidth / (data.length - 1);

    // Calculate zero line position
    const zeroY = margin.top + chartHeight - ((0 - minY) * yScale);

    // Generate grid lines
    const gridLines: JSX.Element[] = [];
    const numGridLines = 5;
    for (let i = 0; i <= numGridLines; i++) {
        const y = margin.top + (chartHeight / numGridLines) * i;
        gridLines.push(
            <line
                key={`grid-${i}`}
                x1={margin.left}
                y1={y}
                x2={margin.left + chartWidth}
                y2={y}
                stroke="#e5e7eb"
                strokeDasharray="3 3"
            />
        );
    }

    // Generate lines
    const linePaths = lines.map(line => {
        const points = data.map((point, index) => {
            const x = margin.left + index * xScale;
            const value = Number(point[line.dataKey]);
            const y = margin.top + chartHeight - ((value - minY) * yScale);
            return `${x},${y}`;
        });

        return (
            <polyline
                key={line.dataKey}
                points={points.join(' ')}
                fill="none"
                stroke={line.color}
                strokeWidth="2"
            />
        );
    });

    // X-axis labels (show every 3rd hour)
    const xAxisLabels = data.map((point, index) => {
        if (index % 3 !== 0) return null;
        const x = margin.left + index * xScale;
        return (
            <text
                key={`x-label-${index}`}
                x={x}
                y={height - margin.bottom + 20}
                textAnchor="middle"
                fontSize="10"
                fill="#666"
            >
                {point[xAxisKey]}
            </text>
        );
    });

    // Y-axis labels
    const yAxisLabels: JSX.Element[] = [];
    for (let i = 0; i <= numGridLines; i++) {
        const value = maxY - ((maxY - minY) / numGridLines) * i;
        const y = margin.top + (chartHeight / numGridLines) * i;
        yAxisLabels.push(
            <text
                key={`y-label-${i}`}
                x={margin.left - 10}
                y={y}
                textAnchor="end"
                dominantBaseline="middle"
                fontSize="10"
                fill="#666"
            >
                {new Intl.NumberFormat('it-IT', { notation: 'compact', compactDisplay: 'short', maximumFractionDigits: 1 }).format(value)}
            </text>
        );
    }

    return (
        <svg width={width} height={height} style={{ display: 'block', margin: '0 auto' }}>
            {gridLines}

            {/* Zero reference line */}
            {minY < 0 && maxY > 0 && (
                <line
                    x1={margin.left}
                    y1={zeroY}
                    x2={margin.left + chartWidth}
                    y2={zeroY}
                    stroke="#6b7280"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                />
            )}

            {/* Axes */}
            <line
                x1={margin.left}
                y1={margin.top}
                x2={margin.left}
                y2={margin.top + chartHeight}
                stroke="#333"
                strokeWidth="1"
            />
            <line
                x1={margin.left}
                y1={margin.top + chartHeight}
                x2={margin.left + chartWidth}
                y2={margin.top + chartHeight}
                stroke="#333"
                strokeWidth="1"
            />

            {linePaths}
            {xAxisLabels}
            {yAxisLabels}

            {/* Y-axis label */}
            <text
                x={15}
                y={margin.top + chartHeight / 2}
                textAnchor="middle"
                fontSize="12"
                fill="#333"
                transform={`rotate(-90, 15, ${margin.top + chartHeight / 2})`}
            >
                {yAxisLabel}
            </text>

            {/* Legend */}
            <g transform={`translate(${width / 2 - (lines.length * 80) / 2}, ${height - 10})`}>
                {lines.map((line, index) => (
                    <g key={`legend-${index}`} transform={`translate(${index * 80}, 0)`}>
                        <line
                            x1="0"
                            y1="0"
                            x2="20"
                            y2="0"
                            stroke={line.color}
                            strokeWidth="2"
                        />
                        <text x="25" y="4" fontSize="10" fill="#333">{line.name}</text>
                    </g>
                ))}
            </g>
        </svg>
    );
};
