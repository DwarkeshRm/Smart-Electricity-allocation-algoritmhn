import React, { useState } from 'react';
import Plotly from 'plotly.js-dist-min';
import createPlotlyComponent from 'react-plotly.js/factory';

const Plot = createPlotlyComponent(Plotly);

const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#8b5cf6'];

const commonLayout = {
  font: { family: 'system-ui' },
  paper_bgcolor: 'transparent',
  plot_bgcolor: 'transparent',
  margin: { l: 60, r: 30, t: 50, b: 80 },
};

const commonConfig = {
  responsive: true,
  displayModeBar: true,
  displaylogo: false,
};

function Charts({ chartData, algorithmNames }) {
  const [activeTab, setActiveTab] = useState('allocation');

  if (!chartData || !algorithmNames) return null;

  const tabs = [
    { id: 'allocation', label: 'Allocation Comparison' },
    { id: 'demand-tpfa', label: 'Demand vs TPFA' },
    { id: 'satisfaction', label: 'Satisfaction Rates' },
    { id: 'shortage', label: 'Shortage Distribution' },
    { id: 'metrics', label: 'Metrics Overview' },
  ];

  const renderAllocationChart = () => {
    const traces = algorithmNames.map((name, i) => ({
      x: chartData.areas,
      y: chartData.allocations[name],
      name: name,
      type: 'bar',
      marker: { color: COLORS[i % COLORS.length] },
    }));

    traces.push({
      x: chartData.areas,
      y: chartData.demands,
      name: 'Demand',
      mode: 'lines+markers',
      type: 'scatter',
      line: { dash: 'dash', color: 'gray', width: 2 },
    });

    traces.push({
      x: chartData.areas,
      y: chartData.min_required,
      name: 'Min Required',
      mode: 'lines+markers',
      type: 'scatter',
      line: { dash: 'dot', color: 'red', width: 2 },
    });

    return (
      <div className="chart-container">
        <Plot
          key="allocation"
          data={traces}
          layout={{
            ...commonLayout,
            barmode: 'group',
            title: 'Electricity Allocation by Area',
            xaxis: { title: 'Area' },
            yaxis: { title: 'MW' },
          }}
          config={commonConfig}
          useResizeHandler
          style={{ width: '100%', height: '100%' }}
        />
      </div>
    );
  };

  const renderDemandTpfaChart = () => {
    const tpfaKey =
      algorithmNames.find((n) => n.includes('TPFA')) || algorithmNames[algorithmNames.length - 1];

    const traces = [
      {
        x: chartData.areas,
        y: chartData.demands,
        name: 'Demand',
        type: 'bar',
        marker: { color: 'gray' },
      },
      {
        x: chartData.areas,
        y: chartData.allocations[tpfaKey],
        name: `${tpfaKey} Allocation`,
        type: 'bar',
        marker: { color: '#2563eb' },
      },
      {
        x: chartData.areas,
        y: chartData.min_required,
        name: 'Min Required',
        mode: 'lines+markers',
        type: 'scatter',
        line: { dash: 'dot', color: 'red', width: 2 },
      },
    ];

    return (
      <div className="chart-container">
        <Plot
          key="demand-tpfa"
          data={traces}
          layout={{
            ...commonLayout,
            barmode: 'group',
            title: `Demand vs ${tpfaKey} Allocation`,
            xaxis: { title: 'Area' },
            yaxis: { title: 'MW' },
          }}
          config={commonConfig}
          useResizeHandler
          style={{ width: '100%', height: '100%' }}
        />
      </div>
    );
  };

  const renderSatisfactionChart = () => {
    const traces = algorithmNames.map((name, i) => ({
      x: chartData.areas,
      y: chartData.satisfaction_rates[name],
      name: name,
      type: 'bar',
      marker: { color: COLORS[i % COLORS.length] },
    }));

    return (
      <div className="chart-container">
        <Plot
          key="satisfaction"
          data={traces}
          layout={{
            ...commonLayout,
            barmode: 'group',
            title: 'Satisfaction Rates by Area',
            xaxis: { title: 'Area' },
            yaxis: { title: 'Satisfaction %' },
            shapes: [
              {
                type: 'line',
                x0: 0,
                x1: 1,
                xref: 'paper',
                y0: 100,
                y1: 100,
                line: { color: 'green', width: 1, dash: 'dash' },
              },
              {
                type: 'line',
                x0: 0,
                x1: 1,
                xref: 'paper',
                y0: 50,
                y1: 50,
                line: { color: 'orange', width: 1, dash: 'dash' },
              },
            ],
          }}
          config={commonConfig}
          useResizeHandler
          style={{ width: '100%', height: '100%' }}
        />
      </div>
    );
  };

  const renderShortageChart = () => {
    const traces = algorithmNames.map((name, i) => {
      const shortages = chartData.areas.map((_, areaIdx) => {
        const demand = chartData.demands[areaIdx];
        const allocation = chartData.allocations[name]
          ? chartData.allocations[name][areaIdx]
          : 0;
        return demand - allocation;
      });

      return {
        x: chartData.areas,
        y: shortages,
        name: name,
        type: 'bar',
        marker: { color: COLORS[i % COLORS.length] },
      };
    });

    return (
      <div className="chart-container">
        <Plot
          key="shortage"
          data={traces}
          layout={{
            ...commonLayout,
            barmode: 'group',
            title: 'Shortage Distribution by Area',
            xaxis: { title: 'Area' },
            yaxis: { title: 'Shortage (MW)' },
          }}
          config={commonConfig}
          useResizeHandler
          style={{ width: '100%', height: '100%' }}
        />
      </div>
    );
  };

  const renderMetricsOverviewChart = () => {
    const keyMetrics = [
      "Jain's Fairness Index",
      'Critical Satisfaction Rate (%)',
      'Utilization Rate (%)',
    ];

    const traces = algorithmNames.map((algoName, i) => {
      const values = keyMetrics.map((metric) => {
        const raw =
          chartData.metrics_comparison &&
          chartData.metrics_comparison[metric] &&
          chartData.metrics_comparison[metric][algoName];
        if (raw == null) return 0;
        // Normalize percentages to 0-1
        if (
          metric === 'Critical Satisfaction Rate (%)' ||
          metric === 'Utilization Rate (%)'
        ) {
          return raw / 100;
        }
        return raw;
      });

      return {
        x: keyMetrics.map((m) =>
          m
            .replace(' (%)', '')
            .replace("Jain's Fairness Index", 'Fairness Index')
        ),
        y: values,
        name: algoName,
        type: 'bar',
        marker: { color: COLORS[i % COLORS.length] },
      };
    });

    return (
      <div className="chart-container">
        <Plot
          key="metrics"
          data={traces}
          layout={{
            ...commonLayout,
            barmode: 'group',
            title: 'Key Metrics Comparison (Normalized)',
            xaxis: { title: 'Metric' },
            yaxis: { title: 'Score (0-1)', range: [0, 1.1] },
          }}
          config={commonConfig}
          useResizeHandler
          style={{ width: '100%', height: '100%' }}
        />
      </div>
    );
  };

  const renderActiveChart = () => {
    switch (activeTab) {
      case 'allocation':
        return renderAllocationChart();
      case 'demand-tpfa':
        return renderDemandTpfaChart();
      case 'satisfaction':
        return renderSatisfactionChart();
      case 'shortage':
        return renderShortageChart();
      case 'metrics':
        return renderMetricsOverviewChart();
      default:
        return renderAllocationChart();
    }
  };

  return (
    <div className="card shadow-sm mb-4">
      <div className="card-header bg-white">
        <h5 className="card-title mb-0">
          <i className="fas fa-chart-area me-2 text-primary"></i>
          Visual Analysis
        </h5>
      </div>
      <div className="card-body">
        <ul className="nav nav-tabs mb-3">
          {tabs.map((tab) => (
            <li className="nav-item" key={tab.id}>
              <button
                className={`nav-link ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            </li>
          ))}
        </ul>
        {renderActiveChart()}
      </div>
    </div>
  );
}

export default Charts;
