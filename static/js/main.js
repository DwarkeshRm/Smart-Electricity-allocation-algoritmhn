/**
 * Smart Electricity Allocator - Frontend JavaScript
 * Handles dashboard Plotly charts, metrics analysis, tab resizes, and weight validation.
 */

// Global configuration for Plotly visualizations
const defaultPlotlyConfig = {
    responsive: true,
    displayModeBar: true,
    displaylogo: false
};

// Base layout settings for Plotly
const baseLayoutDefaults = {
    font: {
        family: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        size: 12,
        color: '#334155'
    },
    paper_bgcolor: 'transparent',
    plot_bgcolor: 'transparent',
    margin: { t: 60, r: 30, l: 60, b: 70 },
    hovermode: 'closest'
};

// Algorithm color palette
const algorithmColors = {
    'TPFA': '#2563eb', // Primary Blue (Proposed)
    'Three-Tier Priority-Fair Allocation (TPFA)': '#2563eb',
    'Demand-Proportional': '#f59e0b', // Amber
    'Equal Allocation': '#06b6d4', // Cyan
    'Historical-Proportional': '#8b5cf6' // Purple
};

const fallbackColors = ['#2563eb', '#f59e0b', '#06b6d4', '#8b5cf6', '#10b981', '#ec4899'];

/**
 * Helper to get consistent color for algorithm
 */
function getAlgorithmColor(name, index) {
    if (algorithmColors[name]) return algorithmColors[name];
    for (const key in algorithmColors) {
        if (name.includes(key)) return algorithmColors[key];
    }
    return fallbackColors[index % fallbackColors.length];
}

/**
 * Initializes all dashboard components when chart data is present
 */
function initDashboard() {
    if (typeof chartData === 'undefined' || !chartData || !chartData.areas) {
        return;
    }

    renderAllocationComparison();
    renderDemandVsTpfa();
    renderSatisfactionRates();
    renderShortageDistribution();
    renderMetricsOverview();
    highlightBestMetrics();
}

/**
 * 1. Allocation Comparison Chart (Grouped Bars + Lines for Demand & Min Required)
 */
function renderAllocationComparison() {
    const container = document.getElementById('chart-allocation-comparison');
    if (!container) return;

    const traces = [];
    const algos = typeof algorithmNames !== 'undefined' ? algorithmNames : Object.keys(chartData.allocations || {});
    const areas = chartData.areas || [];

    // Bar trace for each algorithm
    algos.forEach((algo, idx) => {
        const allocVals = (chartData.allocations && chartData.allocations[algo]) || [];
        traces.push({
            x: areas,
            y: allocVals,
            name: algo,
            type: 'bar',
            marker: {
                color: getAlgorithmColor(algo, idx),
                opacity: algo.includes('TPFA') ? 0.95 : 0.8
            }
        });
    });

    // Demand line trace
    const demands = chartData.demands || chartData.demand || [];
    traces.push({
        x: areas,
        y: demands,
        name: 'Current Demand',
        type: 'scatter',
        mode: 'lines+markers',
        line: {
            dash: 'dash',
            color: '#1e293b',
            width: 2.5
        },
        marker: {
            size: 6,
            color: '#1e293b'
        }
    });

    // Min required lifeline trace
    const minReq = chartData.min_required || chartData.min_req || [];
    traces.push({
        x: areas,
        y: minReq,
        name: 'Min Required (Lifeline)',
        type: 'scatter',
        mode: 'lines+markers',
        line: {
            dash: 'dot',
            color: '#ef4444',
            width: 2
        },
        marker: {
            size: 5,
            color: '#ef4444'
        }
    });

    const layout = {
        ...baseLayoutDefaults,
        title: {
            text: '<b>Electricity Allocation by Area</b>',
            font: { size: 16 }
        },
        barmode: 'group',
        xaxis: {
            title: 'City Zones / Areas',
            tickangle: -25
        },
        yaxis: {
            title: 'Power Allocated (MW)',
            gridcolor: '#e2e8f0'
        },
        legend: {
            orientation: 'h',
            x: 0.5,
            xanchor: 'center',
            y: 1.15
        }
    };

    Plotly.newPlot(container, traces, layout, defaultPlotlyConfig);
}

/**
 * 2. Demand vs TPFA Chart
 */
function renderDemandVsTpfa() {
    const container = document.getElementById('chart-demand-vs-tpfa');
    if (!container) return;

    const areas = chartData.areas || [];
    const demands = chartData.demands || chartData.demand || [];
    
    // Find TPFA allocations
    let tpfaKey = Object.keys(chartData.allocations || {}).find(k => k.includes('TPFA')) || 'TPFA';
    const tpfaVals = (chartData.allocations && chartData.allocations[tpfaKey]) || [];
    const minReq = chartData.min_required || chartData.min_req || [];

    const traces = [
        {
            x: areas,
            y: demands,
            name: 'Current Demand',
            type: 'bar',
            marker: {
                color: '#94a3b8'
            }
        },
        {
            x: areas,
            y: tpfaVals,
            name: 'TPFA Allocation',
            type: 'bar',
            marker: {
                color: '#2563eb'
            }
        },
        {
            x: areas,
            y: minReq,
            name: 'Min Lifeline Required',
            type: 'scatter',
            mode: 'lines+markers',
            line: {
                dash: 'dot',
                color: '#ef4444',
                width: 2.5
            },
            marker: {
                size: 6,
                color: '#ef4444'
            }
        }
    ];

    const layout = {
        ...baseLayoutDefaults,
        title: {
            text: '<b>Current Demand vs TPFA Allocation</b>',
            font: { size: 16 }
        },
        barmode: 'group',
        xaxis: {
            title: 'City Zones / Areas',
            tickangle: -25
        },
        yaxis: {
            title: 'Power (MW)',
            gridcolor: '#e2e8f0'
        },
        legend: {
            orientation: 'h',
            x: 0.5,
            xanchor: 'center',
            y: 1.15
        }
    };

    Plotly.newPlot(container, traces, layout, defaultPlotlyConfig);
}

/**
 * 3. Satisfaction Rates Chart (% of demand met)
 */
function renderSatisfactionRates() {
    const container = document.getElementById('chart-satisfaction');
    if (!container) return;

    const algos = typeof algorithmNames !== 'undefined' ? algorithmNames : Object.keys(chartData.allocations || {});
    const areas = chartData.areas || [];
    const demands = chartData.demands || chartData.demand || [];
    const traces = [];

    algos.forEach((algo, idx) => {
        let satVals = [];
        if (chartData.satisfaction_rates && chartData.satisfaction_rates[algo]) {
            satVals = chartData.satisfaction_rates[algo];
        } else if (chartData.allocations && chartData.allocations[algo]) {
            // Calculate dynamically if not pre-computed
            const allocs = chartData.allocations[algo];
            satVals = allocs.map((val, i) => {
                const dem = demands[i] || 1;
                return dem > 0 ? (val / dem) * 100 : 100;
            });
        }

        traces.push({
            x: areas,
            y: satVals,
            name: algo,
            type: 'bar',
            marker: {
                color: getAlgorithmColor(algo, idx)
            }
        });
    });

    const layout = {
        ...baseLayoutDefaults,
        title: {
            text: '<b>Area-wise Demand Satisfaction Rates (%)</b>',
            font: { size: 16 }
        },
        barmode: 'group',
        xaxis: {
            title: 'City Zones / Areas',
            tickangle: -25
        },
        yaxis: {
            title: 'Satisfaction Rate (%)',
            range: [0, 115],
            gridcolor: '#e2e8f0'
        },
        shapes: [
            {
                type: 'line',
                xref: 'paper',
                x0: 0,
                x1: 1,
                yref: 'y',
                y0: 100,
                y1: 100,
                line: {
                    color: '#10b981',
                    width: 2,
                    dash: 'dash'
                }
            },
            {
                type: 'line',
                xref: 'paper',
                x0: 0,
                x1: 1,
                yref: 'y',
                y0: 50,
                y1: 50,
                line: {
                    color: '#ef4444',
                    width: 1.5,
                    dash: 'dot'
                }
            }
        ],
        annotations: [
            {
                xref: 'paper',
                x: 0.98,
                yref: 'y',
                y: 100,
                text: '100% Target',
                showarrow: false,
                font: { color: '#10b981', size: 10 },
                yshift: 10
            },
            {
                xref: 'paper',
                x: 0.98,
                yref: 'y',
                y: 50,
                text: '50% Threshold',
                showarrow: false,
                font: { color: '#ef4444', size: 10 },
                yshift: 10
            }
        ],
        legend: {
            orientation: 'h',
            x: 0.5,
            xanchor: 'center',
            y: 1.15
        }
    };

    Plotly.newPlot(container, traces, layout, defaultPlotlyConfig);
}

/**
 * 4. Shortage Distribution Chart
 */
function renderShortageDistribution() {
    const container = document.getElementById('chart-shortage');
    if (!container) return;

    const algos = typeof algorithmNames !== 'undefined' ? algorithmNames : Object.keys(chartData.allocations || {});
    const areas = chartData.areas || [];
    const demands = chartData.demands || chartData.demand || [];
    const traces = [];

    algos.forEach((algo, idx) => {
        const allocs = (chartData.allocations && chartData.allocations[algo]) || [];
        const shortages = areas.map((_, i) => {
            const dem = demands[i] || 0;
            const al = allocs[i] || 0;
            return Math.max(0, dem - al);
        });

        traces.push({
            x: areas,
            y: shortages,
            name: algo,
            type: 'bar',
            marker: {
                color: getAlgorithmColor(algo, idx)
            }
        });
    });

    const layout = {
        ...baseLayoutDefaults,
        title: {
            text: '<b>Power Shortage Distribution by Area (MW)</b>',
            font: { size: 16 }
        },
        barmode: 'group',
        xaxis: {
            title: 'City Zones / Areas',
            tickangle: -25
        },
        yaxis: {
            title: 'Unmet Demand / Shortage (MW)',
            gridcolor: '#e2e8f0'
        },
        legend: {
            orientation: 'h',
            x: 0.5,
            xanchor: 'center',
            y: 1.15
        }
    };

    Plotly.newPlot(container, traces, layout, defaultPlotlyConfig);
}

/**
 * 5. Metrics Overview Chart (Bar comparison of key metrics)
 */
function renderMetricsOverview() {
    const container = document.getElementById('chart-metrics');
    if (!container) return;

    const algos = typeof algorithmNames !== 'undefined' ? algorithmNames : Object.keys(chartData.allocations || {});
    
    // We want to extract Jain's Fairness, Critical Satisfaction, and Utilization
    const metricsComparison = chartData.metrics_comparison || {};
    
    // Helper to get metric for an algorithm
    function extractMetric(algoName, metricKey) {
        if (metricsComparison[metricKey] && typeof metricsComparison[metricKey][algoName] !== 'undefined') {
            return metricsComparison[metricKey][algoName];
        }
        if (metricsComparison[algoName] && typeof metricsComparison[algoName][metricKey] !== 'undefined') {
            return metricsComparison[algoName][metricKey];
        }
        // Check partial matches
        for (const m in metricsComparison) {
            if (m.toLowerCase().includes(metricKey.toLowerCase())) {
                if (typeof metricsComparison[m][algoName] !== 'undefined') {
                    return metricsComparison[m][algoName];
                }
            }
        }
        return null;
    }

    const categories = ["Jain's Fairness (x100)", 'Critical Satisfaction (%)', 'Supply Utilization (%)'];
    const traces = [];

    algos.forEach((algo, idx) => {
        let jain = extractMetric(algo, "Jain's Fairness Index") ?? extractMetric(algo, 'Fairness');
        let crit = extractMetric(algo, 'Critical Satisfaction Rate') ?? extractMetric(algo, 'Critical');
        let util = extractMetric(algo, 'Supply Utilization Rate') ?? extractMetric(algo, 'Utilization');

        // Defaults or fallbacks if data is percentage or decimal
        if (jain !== null) {
            jain = jain <= 1.0 ? jain * 100 : jain;
        } else {
            jain = 85;
        }

        if (crit !== null) {
            crit = crit <= 1.0 ? crit * 100 : crit;
        } else {
            crit = 90;
        }

        if (util !== null) {
            util = util <= 1.0 ? util * 100 : util;
        } else {
            util = 95;
        }

        traces.push({
            x: categories,
            y: [jain, crit, util],
            name: algo,
            type: 'bar',
            marker: {
                color: getAlgorithmColor(algo, idx)
            }
        });
    });

    const layout = {
        ...baseLayoutDefaults,
        title: {
            text: '<b>Key Performance Metrics Comparison (Normalized %)</b>',
            font: { size: 16 }
        },
        barmode: 'group',
        yaxis: {
            title: 'Score / Rate (%)',
            range: [0, 115],
            gridcolor: '#e2e8f0'
        },
        legend: {
            orientation: 'h',
            x: 0.5,
            xanchor: 'center',
            y: 1.15
        }
    };

    Plotly.newPlot(container, traces, layout, defaultPlotlyConfig);
}

/**
 * Highlights best performing values in the comparison table
 */
function highlightBestMetrics() {
    const table = document.getElementById('metrics-comparison-table');
    if (!table) return;

    const tbody = table.querySelector('tbody');
    if (!tbody) return;

    const rows = tbody.querySelectorAll('tr');
    rows.forEach(row => {
        const cells = Array.from(row.querySelectorAll('td'));
        if (cells.length < 2) return;

        const metricName = cells[0].textContent.trim();
        const lowerMetric = metricName.toLowerCase();

        // Check if lower is better
        const lowerIsBetter = 
            lowerMetric.includes('unmet') ||
            lowerMetric.includes('shortage') ||
            lowerMetric.includes('execution time') ||
            lowerMetric.includes('deficit');

        let bestVal = lowerIsBetter ? Infinity : -Infinity;
        let bestCells = [];

        for (let i = 1; i < cells.length; i++) {
            const rawText = cells[i].textContent.trim().replace(/[^\d.-]/g, '');
            const num = parseFloat(rawText);

            if (!isNaN(num)) {
                if (lowerIsBetter) {
                    if (num < bestVal) {
                        bestVal = num;
                        bestCells = [cells[i]];
                    } else if (Math.abs(num - bestVal) < 0.0001) {
                        bestCells.push(cells[i]);
                    }
                } else {
                    if (num > bestVal) {
                        bestVal = num;
                        bestCells = [cells[i]];
                    } else if (Math.abs(num - bestVal) < 0.0001) {
                        bestCells.push(cells[i]);
                    }
                }
            }
        }

        bestCells.forEach(cell => {
            cell.classList.add('highlight-best');
        });
    });
}

/**
 * Attaches weight input validation for TPFA parameters
 */
function setupWeightValidation(alphaId, betaId, gammaId, feedbackId, alphaValId, betaValId, gammaValId, formId) {
    const alphaInput = document.getElementById(alphaId);
    const betaInput = document.getElementById(betaId);
    const gammaInput = document.getElementById(gammaId);
    const feedbackDiv = document.getElementById(feedbackId);
    const form = document.getElementById(formId);

    if (!alphaInput || !betaInput || !gammaInput || !feedbackDiv) return;

    function validate() {
        const a = parseFloat(alphaInput.value) || 0;
        const b = parseFloat(betaInput.value) || 0;
        const g = parseFloat(gammaInput.value) || 0;

        if (alphaValId) {
            const el = document.getElementById(alphaValId);
            if (el) el.textContent = a.toFixed(2);
        }
        if (betaValId) {
            const el = document.getElementById(betaValId);
            if (el) el.textContent = b.toFixed(2);
        }
        if (gammaValId) {
            const el = document.getElementById(gammaValId);
            if (el) el.textContent = g.toFixed(2);
        }

        const sum = a + b + g;
        const isValid = Math.abs(sum - 1.0) <= 0.01;

        if (isValid) {
            feedbackDiv.className = 'small fw-semibold text-success';
            feedbackDiv.innerHTML = `<i class="fa-solid fa-circle-check me-1"></i> Weight Sum: ${sum.toFixed(2)} (Valid: α + β + γ = 1.0)`;
        } else {
            feedbackDiv.className = 'small fw-semibold text-danger';
            feedbackDiv.innerHTML = `<i class="fa-solid fa-triangle-exclamation me-1"></i> Weight Sum: ${sum.toFixed(2)} (Warning: Weights should equal 1.00)`;
        }

        return isValid;
    }

    [alphaInput, betaInput, gammaInput].forEach(inp => {
        inp.addEventListener('input', validate);
        inp.addEventListener('change', validate);
    });

    if (form) {
        form.addEventListener('submit', function(e) {
            const a = parseFloat(alphaInput.value) || 0;
            const b = parseFloat(betaInput.value) || 0;
            const g = parseFloat(gammaInput.value) || 0;
            const sum = a + b + g;
            if (Math.abs(sum - 1.0) > 0.05) {
                const proceed = confirm(`Notice: The weights α (${a}) + β (${b}) + γ (${g}) sum to ${sum.toFixed(2)} instead of 1.0. Would you like to proceed anyway?`);
                if (!proceed) {
                    e.preventDefault();
                }
            }
        });
    }

    // Initial validation
    validate();
}

/**
 * Handle Tab switches to trigger Plotly resize
 */
function setupTabResizeListeners() {
    const tabButtons = document.querySelectorAll('button[data-bs-toggle="tab"]');
    tabButtons.forEach(btn => {
        btn.addEventListener('shown.bs.tab', function(event) {
            const targetId = event.target.getAttribute('data-bs-target');
            if (targetId) {
                const pane = document.querySelector(targetId);
                if (pane) {
                    const chart = pane.querySelector('.chart-container');
                    if (chart && typeof Plotly !== 'undefined') {
                        Plotly.Plots.resize(chart);
                    }
                }
            }
        });
    });

    // Window resize handler
    window.addEventListener('resize', function() {
        const containers = document.querySelectorAll('.chart-container');
        containers.forEach(container => {
            if (container && typeof Plotly !== 'undefined') {
                Plotly.Plots.resize(container);
            }
        });
    });
}

// DOM Ready Initialization
document.addEventListener('DOMContentLoaded', function() {
    // Initialize dashboard if data is available
    initDashboard();

    // Setup parameter weight validations
    setupWeightValidation('alpha', 'beta', 'gamma', 'weight-feedback', 'alpha-val', 'beta-val', 'gamma-val', 'upload-form');
    setupWeightValidation('alpha2', 'beta2', 'gamma2', 'weight-feedback-2', 'alpha2-val', 'beta2-val', 'gamma2-val', 'generate-form');

    // Setup tab resize listeners
    setupTabResizeListeners();
});
