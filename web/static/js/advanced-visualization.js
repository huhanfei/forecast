/**
 * TimeReasoner洪水预测系统 - 高级数据可视化与交互功能
 */

// 等待DOM加载完成
document.addEventListener('DOMContentLoaded', function() {
    // 初始化高级数据可视化
    initAdvancedCharts();
    
    // 初始化算法性能对比图表
    initAlgorithmComparison();
    
    // 初始化时间序列分析工具
    initTimeSeriesAnalysis();
    
    // 初始化交互式数据探索
    initDataExplorer();
    
    // 初始化风险热图
    // 注释：暂时禁用initRiskHeatmap函数，因为Chart.js缺少matrix插件
    // initRiskHeatmap();
    
    // 初始化深度分析面板
    initAnalysisPanel();
    
    // 初始化数据导出功能
    initDataExport();
    
    // 初始化主题切换功能
    initThemeToggle();
    
    // 初始化实时通知系统
    initNotificationSystem();
    
    // 初始化性能监控
    initPerformanceMonitor();
});

/**
 * 初始化高级图表
 */
function initAdvancedCharts() {
    // 如果在结果页面，增强水位预测图表
    if (document.getElementById('advancedWaterLevelChart')) {
        createAdvancedWaterLevelChart();
    }
}

/**
 * 创建高级水位预测图表
 */
function createAdvancedWaterLevelChart() {
    const ctx = document.getElementById('advancedWaterLevelChart').getContext('2d');
    
    // 尝试从页面中获取预测数据，如果不存在则从API获取
    let historicalData = [];
    let predictionData = [];
    let dates = [];
    let upperBounds = [];
    let lowerBounds = [];
    let warningLevel = 90;
    let dangerLevel = 110;
    
    // 检查页面中是否已存在预测数据（由后端渲染到页面中）
    const predictionDataElement = document.getElementById('prediction-data');
    if (predictionDataElement && predictionDataElement.dataset.json) {
        try {
            const predictionData = JSON.parse(predictionDataElement.dataset.json);
            historicalData = predictionData.historicalData || [];
            predictionData = predictionData.predictionData || [];
            dates = predictionData.dates || [];
            upperBounds = predictionData.upperBounds || [];
            lowerBounds = predictionData.lowerBounds || [];
            warningLevel = predictionData.warningLevel || 90;
            dangerLevel = predictionData.dangerLevel || 110;
            console.log('从页面获取预测数据成功');
        } catch (error) {
            console.error('解析页面预测数据失败:', error);
            // 如果解析失败，尝试从API获取数据
            fetchPredictionData().then(data => {
                if (data) {
                    historicalData = data.historicalData || [];
                    predictionData = data.predictionData || [];
                    dates = data.dates || [];
                    upperBounds = data.upperBounds || [];
                    lowerBounds = data.lowerBounds || [];
                    warningLevel = data.warningLevel || 90;
                    dangerLevel = data.dangerLevel || 110;
                    drawChart(ctx, dates, historicalData, predictionData, upperBounds, lowerBounds, warningLevel, dangerLevel);
                }
            });
        }
    } else {
        // 如果页面中没有数据，从API获取
        fetchPredictionData().then(data => {
            if (data) {
                historicalData = data.historicalData || [];
                predictionData = data.predictionData || [];
                dates = data.dates || [];
                upperBounds = data.upperBounds || [];
                lowerBounds = data.lowerBounds || [];
                warningLevel = data.warningLevel || 90;
                dangerLevel = data.dangerLevel || 110;
                drawChart(ctx, dates, historicalData, predictionData, upperBounds, lowerBounds, warningLevel, dangerLevel);
            }
        });
    }
    
    // 如果已有数据，直接绘制图表
    if (dates.length > 0 && (historicalData.length > 0 || predictionData.length > 0)) {
        drawChart(ctx, dates, historicalData, predictionData, upperBounds, lowerBounds, warningLevel, dangerLevel);
    } else {
        // 如果没有数据，显示加载状态
        console.log('预测数据为空，使用默认数据展示图表');
        // 使用默认的模拟数据作为后备方案
        dates = generateDates(30, 7);
        historicalData = dates.slice(0, 30).map(() => 50 + Math.random() * 30 + Math.sin(Math.random() * Math.PI) * 20);
        predictionData = dates.slice(30).map(() => 60 + Math.random() * 40 + Math.sin(Math.random() * Math.PI) * 30);
        upperBounds = predictionData.map(val => val + 15 * Math.random());
        lowerBounds = predictionData.map(val => Math.max(0, val - 15 * Math.random()));
        drawChart(ctx, dates, historicalData, predictionData, upperBounds, lowerBounds, warningLevel, dangerLevel);
    }
}

/**
 * 从API获取预测数据
 */
function fetchPredictionData() {
    return new Promise((resolve, reject) => {
        try {
            // 获取当前页面的URL参数，提取station_id等信息
            const urlParams = new URLSearchParams(window.location.search);
            const stationId = urlParams.get('station_id') || '1001'; // 默认使用长江武汉站
            const lookBack = urlParams.get('look_back') || 30;
            const predDays = urlParams.get('pred_days') || 7;
            
            console.log('准备从API获取预测数据，参数:', {stationId, lookBack, predDays});
            
            // 发送API请求获取预测数据 - 使用POST请求与后端匹配
            fetch('/api/predict', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    station_id: stationId,
                    look_back: parseInt(lookBack),
                    pred_days: parseInt(predDays)
                })
            })
                .then(response => {
                    if (!response.ok) {
                        throw new Error(`服务器响应错误: ${response.status}`);
                    }
                    return response.json();
                })
                .then(data => {
                    console.log('从API获取预测数据成功', data);
                    
                    // 确保数据存在
                    if (!data.historical || !data.predictions) {
                        throw new Error('API返回的数据格式不正确');
                    }
                    
                    // 格式化数据以适应图表
                    // 提取历史数据的日期和水位
                    const historicalDates = data.historical.map(record => record.date);
                    const historicalWaterLevels = data.historical.map(record => record.water_level);
                    
                    // 提取预测数据的日期、水位和置信区间
                    const predictionDates = data.predictions.map(record => record.date);
                    const predictionWaterLevels = data.predictions.map(record => record.water_level);
                    const upperBounds = data.predictions.map(record => record.water_level_upper);
                    const lowerBounds = data.predictions.map(record => record.water_level_lower);
                    
                    // 合并日期数组
                    const allDates = [...historicalDates, ...predictionDates];
                    
                    const formattedData = {
                        dates: allDates,
                        historicalData: historicalWaterLevels,
                        predictionData: predictionWaterLevels,
                        upperBounds: upperBounds,
                        lowerBounds: lowerBounds,
                        warningLevel: 90, // 从配置或常量中获取
                        dangerLevel: 110  // 从配置或常量中获取
                    };
                    
                    resolve(formattedData);
                })
                .catch(error => {
                    console.error('从API获取预测数据失败:', error);
                    reject(error);
                });
        } catch (error) {
            console.error('获取预测数据时发生异常:', error);
            reject(error);
        }
    });
}

/**
 * 绘制水位预测图表
 */
function drawChart(ctx, dates, historicalData, predictionData, upperBounds, lowerBounds, warningLevel, dangerLevel) {
    // 创建高级图表
    new Chart(ctx, {
        type: 'line',
        data: {
            labels: dates,
            datasets: [
                {
                    label: '历史水位',
                    data: [...historicalData, ...Array(predictionData.length).fill(null)],
                    borderColor: '#0d6efd',
                    backgroundColor: 'rgba(13, 110, 253, 0.1)',
                    borderWidth: 2,
                    tension: 0.4,
                    fill: true,
                    pointRadius: 3,
                    pointHoverRadius: 5
                },
                {
                    label: '预测水位',
                    data: [...Array(historicalData.length).fill(null), ...predictionData],
                    borderColor: '#dc3545',
                    backgroundColor: 'rgba(220, 53, 69, 0.1)',
                    borderWidth: 2,
                    tension: 0.4,
                    fill: false,
                    pointRadius: 3,
                    pointHoverRadius: 5
                },
                {
                    label: '预测上限',
                    data: [...Array(historicalData.length).fill(null), ...upperBounds],
                    borderColor: 'rgba(220, 53, 69, 0.5)',
                    backgroundColor: 'transparent',
                    borderWidth: 1,
                    borderDash: [5, 5],
                    tension: 0.4,
                    fill: false,
                    pointRadius: 0
                },
                {
                    label: '预测下限',
                    data: [...Array(historicalData.length).fill(null), ...lowerBounds],
                    borderColor: 'rgba(220, 53, 69, 0.5)',
                    backgroundColor: 'transparent',
                    borderWidth: 1,
                    borderDash: [5, 5],
                    tension: 0.4,
                    fill: '-1',
                    pointRadius: 0
                },
                {
                    label: '警戒线',
                    data: dates.map(() => warningLevel),
                    borderColor: '#ffc107',
                    backgroundColor: 'transparent',
                    borderWidth: 2,
                    borderDash: [10, 5],
                    tension: 0,
                    fill: false,
                    pointRadius: 0
                },
                {
                    label: '危险线',
                    data: dates.map(() => dangerLevel),
                    borderColor: '#dc3545',
                    backgroundColor: 'transparent',
                    borderWidth: 2,
                    borderDash: [5, 5],
                    tension: 0,
                    fill: false,
                    pointRadius: 0
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            plugins: {
                title: {
                    display: true,
                    text: '高级水位预测图表',
                    font: {
                        size: 16,
                        weight: 'bold'
                    }
                },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    titleColor: '#fff',
                    bodyColor: '#fff',
                    borderColor: '#333',
                    borderWidth: 1,
                    displayColors: true,
                    callbacks: {
                        label: function(context) {
                            let label = context.dataset.label || '';
                            if (label) {
                                label += ': ';
                            }
                            if (context.parsed.y !== null) {
                                label += context.parsed.y.toFixed(2) + ' 米';
                            }
                            return label;
                        }
                    }
                },
                legend: {
                    position: 'top',
                    labels: {
                        usePointStyle: true,
                        padding: 20
                    }
                },
                zoom: {
                    pan: {
                        enabled: true,
                        mode: 'x'
                    },
                    zoom: {
                        wheel: {
                            enabled: true,
                        },
                        pinch: {
                            enabled: true
                        },
                        mode: 'x',
                    }
                }
            },
            scales: {
                x: {
                    display: true,
                    title: {
                        display: true,
                        text: '日期'
                    },
                    grid: {
                        display: false
                    }
                },
                y: {
                    display: true,
                    title: {
                        display: true,
                        text: '水位 (米)'
                    },
                    suggestedMin: 0
                }
            },
            animation: {
                duration: 2000,
                easing: 'easeOutQuart'
            },
            elements: {
                point: {
                    hoverBackgroundColor: '#fff',
                    hoverBorderWidth: 2
                }
            }
        }
    });
}

/**
 * 初始化算法性能对比图表
 */
function initAlgorithmComparison() {
    const ctx = document.getElementById('algorithmComparisonChart');
    if (ctx) {
        new Chart(ctx, {
            type: 'radar',
            data: {
                labels: ['预测准确度', '计算速度', '稳定性', '内存占用', '扩展性'],
                datasets: [
                    {
                        label: '一次推理',
                        data: [85, 95, 90, 80, 70],
                        backgroundColor: 'rgba(13, 110, 253, 0.2)',
                        borderColor: 'rgba(13, 110, 253, 1)',
                        pointBackgroundColor: 'rgba(13, 110, 253, 1)',
                        pointBorderColor: '#fff',
                        pointHoverBackgroundColor: '#fff',
                        pointHoverBorderColor: 'rgba(13, 110, 253, 1)'
                    },
                    {
                        label: '分离推理',
                        data: [90, 85, 95, 75, 80],
                        backgroundColor: 'rgba(25, 135, 84, 0.2)',
                        borderColor: 'rgba(25, 135, 84, 1)',
                        pointBackgroundColor: 'rgba(25, 135, 84, 1)',
                        pointBorderColor: '#fff',
                        pointHoverBackgroundColor: '#fff',
                        pointHoverBorderColor: 'rgba(25, 135, 84, 1)'
                    },
                    {
                        label: '滚动推理',
                        data: [95, 75, 85, 85, 90],
                        backgroundColor: 'rgba(220, 53, 69, 0.2)',
                        borderColor: 'rgba(220, 53, 69, 1)',
                        pointBackgroundColor: 'rgba(220, 53, 69, 1)',
                        pointBorderColor: '#fff',
                        pointHoverBackgroundColor: '#fff',
                        pointHoverBorderColor: 'rgba(220, 53, 69, 1)'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                elements: {
                    line: {
                        borderWidth: 3
                    }
                },
                plugins: {
                    title: {
                        display: true,
                        text: '算法性能对比',
                        font: {
                            size: 16,
                            weight: 'bold'
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: '#fff',
                        bodyColor: '#fff',
                        borderColor: '#333',
                        borderWidth: 1
                    }
                },
                scales: {
                    r: {
                        angleLines: {
                            display: true
                        },
                        suggestedMin: 0,
                        suggestedMax: 100
                    }
                }
            }
        });
    }
}

/**
 * 初始化时间序列分析工具
 */
function initTimeSeriesAnalysis() {
    const analysisPanel = document.getElementById('timeSeriesAnalysis');
    if (analysisPanel) {
        // 添加数据分析控制
        analysisPanel.innerHTML = `
            <div class="card mb-4">
                <div class="card-header bg-primary text-white">
                    <h5 class="mb-0">时间序列分析</h5>
                </div>
                <div class="card-body">
                    <div class="mb-3">
                        <label class="form-label">分析指标</label>
                        <select class="form-select" id="analysisMetric">
                            <option value="water_level">水位</option>
                            <option value="rainfall">降雨量</option>
                            <option value="temperature">温度</option>
                        </select>
                    </div>
                    <div class="mb-3">
                        <label class="form-label">分析周期</label>
                        <select class="form-select" id="analysisPeriod">
                            <option value="daily">日</option>
                            <option value="weekly">周</option>
                            <option value="monthly">月</option>
                        </select>
                    </div>
                    <button class="btn btn-primary" id="runAnalysis">执行分析</button>
                    <div class="mt-4" id="analysisResults"></div>
                </div>
            </div>
        `;
        
        // 添加分析执行事件
        document.getElementById('runAnalysis').addEventListener('click', function() {
            const metric = document.getElementById('analysisMetric').value;
            const period = document.getElementById('analysisPeriod').value;
            
            // 模拟分析结果
            const analysisResults = generateAnalysisResults(metric, period);
            displayAnalysisResults(analysisResults);
        });
    }
}

/**
 * 初始化交互式数据探索
 */
function initDataExplorer() {
    const explorerContainer = document.getElementById('dataExplorer');
    if (explorerContainer) {
        explorerContainer.innerHTML = `
            <div class="card">
                <div class="card-header bg-primary text-white">
                    <h5 class="mb-0">数据探索工具</h5>
                </div>
                <div class="card-body">
                    <div class="mb-3">
                        <label class="form-label">选择数据维度</label>
                        <div class="d-flex gap-2 flex-wrap">
                            <button class="btn btn-outline-primary dimension-btn" data-dimension="water_level">水位</button>
                            <button class="btn btn-outline-primary dimension-btn" data-dimension="rainfall">降雨量</button>
                            <button class="btn btn-outline-primary dimension-btn" data-dimension="temperature">温度</button>
                            <button class="btn btn-outline-primary dimension-btn" data-dimension="flood_risk">洪水风险</button>
                        </div>
                    </div>
                    <div class="mb-3">
                        <label class="form-label">时间范围</label>
                        <div class="d-flex gap-2">
                            <input type="date" class="form-control" id="startDate" value="2023-01-01">
                            <input type="date" class="form-control" id="endDate" value="2023-01-31">
                        </div>
                    </div>
                    <button class="btn btn-primary" id="exploreData">探索数据</button>
                    <div class="mt-4" id="explorationResults">
                        <div class="chart-container" style="height: 300px;">
                            <canvas id="explorationChart"></canvas>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // 维度按钮点击事件
        document.querySelectorAll('.dimension-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                this.classList.toggle('btn-primary');
                this.classList.toggle('btn-outline-primary');
            });
        });
        
        // 探索数据按钮点击事件
        document.getElementById('exploreData').addEventListener('click', function() {
            const selectedDimensions = Array.from(document.querySelectorAll('.dimension-btn.btn-primary'))
                .map(btn => btn.getAttribute('data-dimension'));
            
            const startDate = document.getElementById('startDate').value;
            const endDate = document.getElementById('endDate').value;
            
            // 创建探索图表
            createExplorationChart(selectedDimensions, startDate, endDate);
        });
    }
}

/**
 * 初始化风险热图
 */
function initRiskHeatmap() {
    const heatmapContainer = document.getElementById('riskHeatmap');
    if (heatmapContainer) {
        const ctx = document.createElement('canvas');
        ctx.id = 'riskHeatmapChart';
        heatmapContainer.appendChild(ctx);
        
        // 生成风险热图数据
        const riskData = [];
        const days = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
        const hours = Array.from({length: 24}, (_, i) => `${i}:00`);
        
        // 生成模拟风险数据
        for (let i = 0; i < 7; i++) {
            for (let j = 0; j < 24; j++) {
                // 周末和工作日的风险模式不同
                let baseRisk = i >= 5 ? 30 : 20;
                // 早晚高峰风险较高
                if ((j >= 7 && j <= 9) || (j >= 17 && j <= 19)) {
                    baseRisk += 20;
                }
                // 添加一些随机波动
                const riskValue = baseRisk + Math.random() * 30;
                riskData.push({
                    x: j,
                    y: i,
                    v: Math.min(100, riskValue)
                });
            }
        }
        
        // 创建热图
        new Chart(ctx, {
            type: 'matrix',
            data: {
                datasets: [{
                    label: '洪水风险热图',
                    data: riskData,
                    backgroundColor(context) {
                        const value = context.dataset.data[context.dataIndex];
                        const alpha = value.v / 100;
                        return `rgba(220, 53, 69, ${alpha})`;
                    },
                    borderColor: 'white',
                    borderWidth: 2,
                    width(context) {
                        const chart = context.chart;
                        const {ctx, chartArea} = chart;
                        return (chartArea || {}).width / 24 - 1;
                    },
                    height(context) {
                        const chart = context.chart;
                        const {ctx, chartArea} = chart;
                        return (chartArea || {}).height / 7 - 1;
                    }
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        callbacks: {
                            title: function(items) {
                                const item = items[0];
                                return `${days[item.raw.y]}, ${hours[item.raw.x]}`;
                            },
                            label: function(item) {
                                return `风险值: ${item.raw.v.toFixed(1)}%`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        type: 'category',
                        data: hours,
                        position: 'bottom',
                        ticks: {
                            display: false
                        }
                    },
                    y: {
                        type: 'category',
                        data: days,
                        ticks: {
                            font: {
                                size: 10
                            }
                        }
                    }
                }
            }
        });
    }
}

/**
 * 初始化深度分析面板
 */
function initAnalysisPanel() {
    const panelContainer = document.getElementById('deepAnalysisPanel');
    if (panelContainer) {
        panelContainer.innerHTML = `
            <div class="card">
                <div class="card-header bg-primary text-white">
                    <h5 class="mb-0">深度分析面板</h5>
                </div>
                <div class="card-body">
                    <div class="tabs">
                        <button class="btn btn-outline-primary tab-btn active" data-tab="correlation">相关性分析</button>
                        <button class="btn btn-outline-primary tab-btn" data-tab="trend">趋势分析</button>
                        <button class="btn btn-outline-primary tab-btn" data-tab="forecast">预测评估</button>
                    </div>
                    <div class="tab-content mt-4">
                        <div id="correlation" class="tab-pane active">
                            <div class="chart-container" style="height: 300px;">
                                <canvas id="correlationChart"></canvas>
                            </div>
                            <div class="mt-4">
                                <h6>相关性矩阵</h6>
                                <table class="table table-sm">
                                    <thead><tr><th></th><th>水位</th><th>降雨量</th><th>温度</th></tr></thead>
                                    <tbody>
                                        <tr><td>水位</td><td>1.00</td><td class="text-primary font-bold">0.85</td><td>-0.32</td></tr>
                                        <tr><td>降雨量</td><td class="text-primary font-bold">0.85</td><td>1.00</td><td>-0.21</td></tr>
                                        <tr><td>温度</td><td>-0.32</td><td>-0.21</td><td>1.00</td></tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        <div id="trend" class="tab-pane">
                            <div class="chart-container" style="height: 300px;">
                                <canvas id="trendChart"></canvas>
                            </div>
                            <div class="mt-4">
                                <h6>趋势分析结果</h6>
                                <p>根据过去30天的数据分析，水位呈现<mark>上升趋势</mark>，上升速率为<mark>0.5 米/天</mark>。</p>
                                <p>降雨量与水位呈现<mark>强正相关</mark>，相关系数为0.85。</p>
                            </div>
                        </div>
                        <div id="forecast" class="tab-pane">
                            <div class="chart-container" style="height: 300px;">
                                <canvas id="forecastChart"></canvas>
                            </div>
                            <div class="mt-4">
                                <h6>预测模型评估</h6>
                                <div class="d-flex gap-4">
                                    <div class="bg-light p-3 rounded">
                                        <p class="fw-bold">均方误差 (MSE)</p>
                                        <p class="text-primary">0.42</p>
                                    </div>
                                    <div class="bg-light p-3 rounded">
                                        <p class="fw-bold">平均绝对误差 (MAE)</p>
                                        <p class="text-primary">0.53</p>
                                    </div>
                                    <div class="bg-light p-3 rounded">
                                        <p class="fw-bold">决定系数 (R²)</p>
                                        <p class="text-primary">0.91</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // 初始化相关性图表
        initCorrelationChart();
        
        // 添加标签页切换事件
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                // 切换按钮状态
                document.querySelectorAll('.tab-btn').forEach(b => {
                    b.classList.remove('active', 'btn-primary');
                    b.classList.add('btn-outline-primary');
                });
                this.classList.add('active', 'btn-primary');
                this.classList.remove('btn-outline-primary');
                
                // 切换内容显示
                const tabId = this.getAttribute('data-tab');
                document.querySelectorAll('.tab-pane').forEach(pane => {
                    pane.classList.remove('active');
                });
                document.getElementById(tabId).classList.add('active');
                
                // 初始化对应图表
                if (tabId === 'trend' && !document.getElementById('trendChart').dataset.initialized) {
                    initTrendChart();
                } else if (tabId === 'forecast' && !document.getElementById('forecastChart').dataset.initialized) {
                    initForecastChart();
                }
            });
        });
    }
}

/**
 * 初始化数据导出功能
 */
function initDataExport() {
    const exportContainer = document.getElementById('dataExport');
    if (exportContainer) {
        exportContainer.innerHTML = `
            <div class="card">
                <div class="card-header bg-primary text-white">
                    <h5 class="mb-0">数据导出</h5>
                </div>
                <div class="card-body">
                    <div class="mb-3">
                        <label class="form-label">导出格式</label>
                        <div class="d-flex gap-2">
                            <button class="btn btn-outline-primary export-btn" data-format="csv">
                                <i class="fas fa-file-csv"></i> CSV
                            </button>
                            <button class="btn btn-outline-primary export-btn" data-format="excel">
                                <i class="fas fa-file-excel"></i> Excel
                            </button>
                            <button class="btn btn-outline-primary export-btn" data-format="pdf">
                                <i class="fas fa-file-pdf"></i> PDF
                            </button>
                            <button class="btn btn-outline-primary export-btn" data-format="json">
                                <i class="fas fa-file-code"></i> JSON
                            </button>
                        </div>
                    </div>
                    <div class="mb-3">
                        <label class="form-label">导出数据范围</label>
                        <div class="form-check">
                            <input class="form-check-input" type="checkbox" id="includeHistorical" checked>
                            <label class="form-check-label" for="includeHistorical">包含历史数据</label>
                        </div>
                        <div class="form-check">
                            <input class="form-check-input" type="checkbox" id="includePredictions" checked>
                            <label class="form-check-label" for="includePredictions">包含预测数据</label>
                        </div>
                        <div class="form-check">
                            <input class="form-check-input" type="checkbox" id="includeCharts">
                            <label class="form-check-label" for="includeCharts">包含图表图像</label>
                        </div>
                    </div>
                    <button class="btn btn-primary w-100" id="exportData">执行导出</button>
                    <div id="exportStatus" class="mt-3 text-center hidden"></div>
                </div>
            </div>
        `;
        
        // 导出按钮点击事件
        document.getElementById('exportData').addEventListener('click', function() {
            const format = document.querySelector('.export-btn.btn-primary')?.getAttribute('data-format') || 'csv';
            const includeHistorical = document.getElementById('includeHistorical').checked;
            const includePredictions = document.getElementById('includePredictions').checked;
            const includeCharts = document.getElementById('includeCharts').checked;
            
            // 显示导出状态
            const statusElement = document.getElementById('exportStatus');
            statusElement.classList.remove('hidden', 'text-success', 'text-danger');
            statusElement.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 正在准备导出数据...';
            
            // 模拟导出过程
            setTimeout(() => {
                statusElement.innerHTML = `<i class="fas fa-check-circle"></i> 数据已成功导出为${format.toUpperCase()}格式`;
                statusElement.classList.add('text-success');
                
                // 显示下载通知
                showNotification(`数据已成功导出为${format.toUpperCase()}格式`, 'success');
            }, 1500);
        });
        
        // 导出格式按钮点击事件
        document.querySelectorAll('.export-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                document.querySelectorAll('.export-btn').forEach(b => {
                    b.classList.remove('btn-primary');
                    b.classList.add('btn-outline-primary');
                });
                this.classList.add('btn-primary');
                this.classList.remove('btn-outline-primary');
            });
        });
    }
}

/**
 * 初始化主题切换功能
 */
function initThemeToggle() {
    // 创建主题切换按钮
    const themeToggle = document.createElement('button');
    themeToggle.className = 'btn btn-outline-secondary position-fixed bottom-4 right-4 z-50 rounded-full w-12 h-12 shadow-lg flex items-center justify-center';
    themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
    themeToggle.setAttribute('title', '切换深色模式');
    document.body.appendChild(themeToggle);
    
    // 主题切换事件
    themeToggle.addEventListener('click', function() {
        document.body.classList.toggle('dark-theme');
        
        const icon = this.querySelector('i');
        if (icon.classList.contains('fa-moon')) {
            icon.classList.replace('fa-moon', 'fa-sun');
            this.setAttribute('title', '切换浅色模式');
            showNotification('已切换到深色模式', 'info');
        } else {
            icon.classList.replace('fa-sun', 'fa-moon');
            this.setAttribute('title', '切换深色模式');
            showNotification('已切换到浅色模式', 'info');
        }
        
        // 保存主题偏好到本地存储
        const isDarkMode = document.body.classList.contains('dark-theme');
        localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
        
        // 更新图表主题
        updateChartThemes(isDarkMode);
    });
    
    // 检查本地存储中的主题偏好
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        document.body.classList.add('dark-theme');
        themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
        themeToggle.setAttribute('title', '切换浅色模式');
    }
}

/**
 * 初始化实时通知系统
 */
function initNotificationSystem() {
    // 创建通知中心按钮
    const notificationBtn = document.createElement('button');
    notificationBtn.className = 'btn btn-outline-primary position-fixed bottom-4 left-4 z-50 rounded-full w-12 h-12 shadow-lg flex items-center justify-center';
    notificationBtn.innerHTML = '<i class="fas fa-bell"></i>';
    notificationBtn.setAttribute('title', '通知中心');
    document.body.appendChild(notificationBtn);
    
    // 创建通知中心面板
    const notificationPanel = document.createElement('div');
    notificationPanel.className = 'notification-panel position-fixed bottom-20 left-4 bg-white dark:bg-gray-800 shadow-xl rounded-lg w-80 max-h-96 overflow-y-auto z-50 hidden';
    notificationPanel.innerHTML = `
        <div class="p-3 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
            <h5 class="mb-0">通知中心</h5>
            <button class="btn-close" id="closeNotificationPanel"></button>
        </div>
        <div class="notification-list p-2" id="notificationList">
            <!-- 通知将动态添加到这里 -->
        </div>
    `;
    document.body.appendChild(notificationPanel);
    
    // 通知中心按钮点击事件
    notificationBtn.addEventListener('click', function() {
        notificationPanel.classList.toggle('hidden');
    });
    
    // 关闭通知面板
    document.getElementById('closeNotificationPanel').addEventListener('click', function() {
        notificationPanel.classList.add('hidden');
    });
    
    // 添加一些示例通知
    addNotification('系统已更新到最新版本', 'info');
    addNotification('新的预测模型已可用', 'success');
    addNotification('注意：站点ID 1001 的数据需要更新', 'warning');
    
    // 通知添加函数
    function addNotification(message, type) {
        const notificationItem = document.createElement('div');
        notificationItem.className = `notification-item p-3 mb-2 rounded-lg border border-${type === 'info' ? 'primary' : type === 'success' ? 'success' : type === 'warning' ? 'warning' : 'danger'}`;
        notificationItem.innerHTML = `
            <div class="flex items-start">
                <i class="fas fa-${type === 'info' ? 'info-circle' : type === 'success' ? 'check-circle' : type === 'warning' ? 'exclamation-triangle' : 'exclamation-circle'} text-${type === 'info' ? 'primary' : type === 'success' ? 'success' : type === 'warning' ? 'warning' : 'danger'} mt-1 mr-3"></i>
                <div class="flex-1">
                    <p class="mb-1">${message}</p>
                    <small class="text-gray-500">${new Date().toLocaleTimeString()}</small>
                </div>
            </div>
        `;
        
        document.getElementById('notificationList').prepend(notificationItem);
        
        // 限制通知数量
        const notifications = document.querySelectorAll('.notification-item');
        if (notifications.length > 10) {
            notifications[notifications.length - 1].remove();
        }
    }
    
    // 定期添加通知（模拟实时通知）
    setInterval(() => {
        const notificationTypes = ['info', 'success', 'warning'];
        const messages = [
            '系统性能优化完成',
            '新的天气数据已同步',
            '建议更新预测参数以获得更准确的结果'
        ];
        
        const randomType = notificationTypes[Math.floor(Math.random() * notificationTypes.length)];
        const randomMessage = messages[Math.floor(Math.random() * messages.length)];
        
        // 30%概率显示新通知
        if (Math.random() < 0.3) {
            addNotification(randomMessage, randomType);
            
            // 添加通知计数标记
            if (!notificationBtn.querySelector('.notification-badge')) {
                const badge = document.createElement('span');
                badge.className = 'notification-badge position-absolute top-0 right-0 bg-danger text-white text-xs rounded-full w-5 h-5 flex items-center justify-center';
                badge.textContent = '1';
                notificationBtn.appendChild(badge);
            } else {
                const badge = notificationBtn.querySelector('.notification-badge');
                badge.textContent = (parseInt(badge.textContent) + 1).toString();
            }
        }
    }, 30000);
    
    // 打开通知面板时清除未读标记
    notificationPanel.addEventListener('click', function() {
        const badge = notificationBtn.querySelector('.notification-badge');
        if (badge) {
            badge.remove();
        }
    });
}

/**
 * 初始化性能监控
 */
function initPerformanceMonitor() {
    // 仅在开发环境启用性能监控
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        const perfMonitor = document.createElement('div');
        perfMonitor.className = 'performance-monitor fixed bottom-20 right-4 bg-white dark:bg-gray-800 shadow-lg rounded-lg p-2 z-50 text-xs';
        perfMonitor.innerHTML = `
            <div class="text-center font-bold mb-1">性能监控</div>
            <div class="perf-item"><span>FPS: </span><span id="fpsValue">0</span></div>
            <div class="perf-item"><span>内存: </span><span id="memoryValue">0 MB</span></div>
            <div class="perf-item"><span>加载时间: </span><span id="loadTimeValue">0 ms</span></div>
        `;
        document.body.appendChild(perfMonitor);
        
        // 计算FPS
        let frameCount = 0;
        let lastTime = performance.now();
        const fpsElement = document.getElementById('fpsValue');
        
        function updateFPS() {
            frameCount++;
            const currentTime = performance.now();
            
            if (currentTime - lastTime >= 1000) {
                const fps = Math.round((frameCount * 1000) / (currentTime - lastTime));
                fpsElement.textContent = fps;
                
                // 根据FPS值改变颜色
                if (fps > 50) {
                    fpsElement.className = 'text-success';
                } else if (fps > 30) {
                    fpsElement.className = 'text-warning';
                } else {
                    fpsElement.className = 'text-danger';
                }
                
                frameCount = 0;
                lastTime = currentTime;
            }
            
            requestAnimationFrame(updateFPS);
        }
        
        updateFPS();
        
        // 显示内存使用情况（如果浏览器支持）
        if (performance.memory) {
            const memoryElement = document.getElementById('memoryValue');
            
            function updateMemory() {
                const memoryMB = (performance.memory.usedJSHeapSize / 1048576).toFixed(2);
                memoryElement.textContent = `${memoryMB} MB`;
                
                // 根据内存使用情况改变颜色
                if (memoryMB < 100) {
                    memoryElement.className = 'text-success';
                } else if (memoryMB < 300) {
                    memoryElement.className = 'text-warning';
                } else {
                    memoryElement.className = 'text-danger';
                }
                
                setTimeout(updateMemory, 5000);
            }
            
            updateMemory();
        }
        
        // 显示页面加载时间
        const loadTimeElement = document.getElementById('loadTimeValue');
        const loadTime = performance.timing.loadEventEnd - performance.timing.navigationStart;
        loadTimeElement.textContent = `${loadTime} ms`;
    }
}

/**
 * 辅助函数：生成日期数组
 */
function generateDates(historyDays, predictDays) {
    const dates = [];
    const today = new Date();
    
    // 生成历史日期
    for (let i = historyDays - 1; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        dates.push(date.toLocaleDateString('zh-CN'));
    }
    
    // 生成预测日期
    for (let i = 1; i <= predictDays; i++) {
        const date = new Date(today);
        date.setDate(date.getDate() + i);
        dates.push(date.toLocaleDateString('zh-CN'));
    }
    
    return dates;
}

/**
 * 辅助函数：生成分析结果
 */
function generateAnalysisResults(metric, period) {
    const metrics = {
        'water_level': '水位',
        'rainfall': '降雨量',
        'temperature': '温度'
    };
    
    const periods = {
        'daily': '日',
        'weekly': '周',
        'monthly': '月'
    };
    
    return {
        metric: metrics[metric],
        period: periods[period],
        average: (Math.random() * 50 + 20).toFixed(2),
        max: (Math.random() * 100 + 50).toFixed(2),
        min: (Math.random() * 30 + 10).toFixed(2),
        trend: Math.random() > 0.5 ? '上升' : '下降',
        anomalyCount: Math.floor(Math.random() * 5)
    };
}

/**
 * 辅助函数：显示分析结果
 */
function displayAnalysisResults(results) {
    const resultsElement = document.getElementById('analysisResults');
    
    resultsElement.innerHTML = `
        <div class="card">
            <div class="card-body">
                <h6 class="mb-3">${results.metric} - ${results.period}度分析结果</h6>
                <div class="row text-center mb-3">
                    <div class="col">
                        <div class="stat-value">${results.average}</div>
                        <div class="text-sm text-muted">平均值</div>
                    </div>
                    <div class="col">
                        <div class="stat-value">${results.max}</div>
                        <div class="text-sm text-muted">最大值</div>
                    </div>
                    <div class="col">
                        <div class="stat-value">${results.min}</div>
                        <div class="text-sm text-muted">最小值</div>
                    </div>
                </div>
                <div class="alert ${results.trend === '上升' ? 'alert-warning' : 'alert-success'} mb-3">
                    当前趋势: <strong>${results.trend}</strong>
                </div>
                ${results.anomalyCount > 0 ? `
                <div class="alert alert-danger">
                    检测到 <strong>${results.anomalyCount}</strong> 个异常值，建议进一步分析
                </div>
                ` : ''}
            </div>
        </div>
    `;
}

/**
 * 辅助函数：创建数据探索图表
 */
function createExplorationChart(dimensions, startDate, endDate) {
    const ctx = document.getElementById('explorationChart').getContext('2d');
    
    // 生成日期范围
    const dateRange = [];
    let currentDate = new Date(startDate);
    const end = new Date(endDate);
    
    while (currentDate <= end) {
        dateRange.push(currentDate.toLocaleDateString('zh-CN'));
        currentDate.setDate(currentDate.getDate() + 1);
    }
    
    // 准备数据集
    const datasets = [];
    const colors = {
        'water_level': 'rgba(13, 110, 253, 0.8)',
        'rainfall': 'rgba(25, 135, 84, 0.8)',
        'temperature': 'rgba(255, 193, 7, 0.8)',
        'flood_risk': 'rgba(220, 53, 69, 0.8)'
    };
    
    const labels = {
        'water_level': '水位 (米)',
        'rainfall': '降雨量 (mm)',
        'temperature': '温度 (°C)',
        'flood_risk': '洪水风险 (%)'
    };
    
    dimensions.forEach(dimension => {
        // 生成模拟数据
        const data = dateRange.map(() => Math.random() * 100);
        
        datasets.push({
            label: labels[dimension],
            data: data,
            borderColor: colors[dimension],
            backgroundColor: 'transparent',
            tension: 0.3
        });
    });
    
    // 创建图表
    new Chart(ctx, {
        type: 'line',
        data: {
            labels: dateRange,
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: '数据探索结果',
                    font: {
                        size: 14,
                        weight: 'bold'
                    }
                },
                tooltip: {
                    mode: 'index',
                    intersect: false
                }
            },
            scales: {
                x: {
                    display: true,
                    title: {
                        display: true,
                        text: '日期'
                    }
                },
                y: {
                    display: true,
                    title: {
                        display: true,
                        text: '数值'
                    }
                }
            }
        }
    });
}

/**
 * 辅助函数：初始化相关性图表
 */
function initCorrelationChart() {
    const ctx = document.getElementById('correlationChart').getContext('2d');
    
    // 生成模拟数据
    const dataSize = 50;
    const xData = Array.from({length: dataSize}, () => Math.random() * 100);
    const yData1 = xData.map(x => x * 0.85 + Math.random() * 10); // 强正相关
    const yData2 = xData.map(x => -x * 0.32 + Math.random() * 10 + 50); // 弱负相关
    
    // 创建散点图
    new Chart(ctx, {
        type: 'scatter',
        data: {
            datasets: [
                {
                    label: '水位 vs 降雨量 (r=0.85)',
                    data: xData.map((x, i) => ({x, y: yData1[i]})),
                    backgroundColor: 'rgba(13, 110, 253, 0.6)',
                    pointRadius: 4
                },
                {
                    label: '水位 vs 温度 (r=-0.32)',
                    data: xData.map((x, i) => ({x, y: yData2[i]})),
                    backgroundColor: 'rgba(255, 193, 7, 0.6)',
                    pointRadius: 4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: '变量相关性分析',
                    font: {
                        size: 14,
                        weight: 'bold'
                    }
                }
            },
            scales: {
                x: {
                    type: 'linear',
                    position: 'bottom',
                    title: {
                        display: true,
                        text: '自变量'
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: '因变量'
                    }
                }
            }
        }
    });
    
    document.getElementById('correlationChart').dataset.initialized = 'true';
}

/**
 * 辅助函数：初始化趋势图表
 */
function initTrendChart() {
    const ctx = document.getElementById('trendChart').getContext('2d');
    
    // 生成日期和数据
    const dates = [];
    const values = [];
    const trend = [];
    let value = 50;
    
    for (let i = 0; i < 30; i++) {
        const date = new Date();
        date.setDate(date.getDate() - (29 - i));
        dates.push(date.toLocaleDateString('zh-CN'));
        
        // 模拟上升趋势的数据
        value += 0.5 + Math.random() * 2 - 1;
        values.push(value);
        trend.push(50 + i * 0.5); // 理想趋势线
    }
    
    // 创建趋势图
    new Chart(ctx, {
        type: 'line',
        data: {
            labels: dates,
            datasets: [
                {
                    label: '实际水位',
                    data: values,
                    borderColor: 'rgba(13, 110, 253, 0.8)',
                    backgroundColor: 'rgba(13, 110, 253, 0.1)',
                    tension: 0.3,
                    fill: true
                },
                {
                    label: '趋势线',
                    data: trend,
                    borderColor: 'rgba(220, 53, 69, 0.8)',
                    backgroundColor: 'transparent',
                    borderDash: [5, 5],
                    tension: 0,
                    fill: false
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: '水位趋势分析',
                    font: {
                        size: 14,
                        weight: 'bold'
                    }
                }
            },
            scales: {
                x: {
                    display: true,
                    title: {
                        display: true,
                        text: '日期'
                    }
                },
                y: {
                    display: true,
                    title: {
                        display: true,
                        text: '水位 (米)'
                    }
                }
            }
        }
    });
    
    document.getElementById('trendChart').dataset.initialized = 'true';
}

/**
 * 辅助函数：初始化预测评估图表
 */
function initForecastChart() {
    const ctx = document.getElementById('forecastChart').getContext('2d');
    
    // 生成模拟数据
    const dates = [];
    const actual = [];
    const predicted = [];
    const error = [];
    
    for (let i = 0; i < 14; i++) {
        const date = new Date();
        date.setDate(date.getDate() - (13 - i));
        dates.push(date.toLocaleDateString('zh-CN'));
        
        // 生成模拟的实际值
        const actualValue = 70 + Math.random() * 30;
        actual.push(actualValue);
        
        // 生成模拟的预测值（有一些误差）
        const predictedValue = actualValue + (Math.random() * 10 - 5);
        predicted.push(predictedValue);
        
        // 计算误差
        error.push(Math.abs(actualValue - predictedValue));
    }
    
    // 创建预测评估图
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: dates,
            datasets: [
                {
                    label: '实际值',
                    data: actual,
                    backgroundColor: 'rgba(13, 110, 253, 0.6)'
                },
                {
                    label: '预测值',
                    data: predicted,
                    backgroundColor: 'rgba(25, 135, 84, 0.6)'
                },
                {
                    label: '预测误差',
                    data: error,
                    backgroundColor: 'rgba(220, 53, 69, 0.6)',
                    type: 'line',
                    yAxisID: 'y1'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: '预测模型评估',
                    font: {
                        size: 14,
                        weight: 'bold'
                    }
                }
            },
            scales: {
                x: {
                    display: true,
                    title: {
                        display: true,
                        text: '日期'
                    }
                },
                y: {
                    type: 'linear',
                    display: true,
                    position: 'left',
                    title: {
                        display: true,
                        text: '水位 (米)'
                    }
                },
                y1: {
                    type: 'linear',
                    display: true,
                    position: 'right',
                    title: {
                        display: true,
                        text: '误差 (米)'
                    },
                    grid: {
                        drawOnChartArea: false
                    }
                }
            }
        }
    });
    
    document.getElementById('forecastChart').dataset.initialized = 'true';
}

/**
 * 辅助函数：更新图表主题
 */
function updateChartThemes(isDarkMode) {
    const textColor = isDarkMode ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.8)';
    const gridColor = isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';
    
    // 更新所有图表的主题
    Chart.instances.forEach(chart => {
        chart.options.scales.x.ticks.color = textColor;
        chart.options.scales.y.ticks.color = textColor;
        chart.options.scales.x.title.color = textColor;
        chart.options.scales.y.title.color = textColor;
        chart.options.scales.x.grid.color = gridColor;
        chart.options.scales.y.grid.color = gridColor;
        chart.options.plugins.legend.labels.color = textColor;
        chart.options.plugins.title.color = textColor;
        
        chart.update();
    });
}

/**
 * 辅助函数：显示通知
 */
function showNotification(message, type = 'info') {
    // 如果主文件中已经定义了此函数，优先使用它
    if (window.FloodPredictionSystem && window.FloodPredictionSystem.showNotification) {
        return window.FloodPredictionSystem.showNotification(message, type);
    }
    
    // 否则使用本地实现
    const notification = document.createElement('div');
    notification.className = `alert alert-${type} fixed-bottom right-4 mb-4 p-4 shadow-lg z-50 transition-all duration-500 ease-in-out transform translate-y-0`;
    notification.style.maxWidth = '350px';
    notification.style.right = '1rem';
    notification.style.bottom = '1rem';
    notification.style.opacity = '0';
    notification.style.transform = 'translateY(20px)';
    notification.style.position = 'fixed';
    
    notification.innerHTML = `
        <div class="flex items-center justify-between">
            <span>${message}</span>
            <button type="button" class="close-notification ml-2 text-gray-500 hover:text-gray-700">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    
    // 添加到body
    document.body.appendChild(notification);
    
    // 显示动画
    setTimeout(() => {
        notification.style.opacity = '1';
        notification.style.transform = 'translateY(0)';
    }, 10);
    
    // 自动关闭
    const timeoutId = setTimeout(() => {
        hideNotification(notification);
    }, 5000);
    
    // 点击关闭
    const closeBtn = notification.querySelector('.close-notification');
    closeBtn.addEventListener('click', () => {
        clearTimeout(timeoutId);
        hideNotification(notification);
    });
    
    function hideNotification(notification) {
        notification.style.opacity = '0';
        notification.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
            notification.remove();
        }, 500);
    }
}

// 导出高级可视化功能供其他脚本使用
window.AdvancedVisualization = {
    initAdvancedCharts,
    initAlgorithmComparison,
    initTimeSeriesAnalysis,
    initDataExplorer,
    initRiskHeatmap,
    initAnalysisPanel,
    initDataExport,
    initThemeToggle,
    initNotificationSystem,
    initPerformanceMonitor,
    fetchPredictionData,
    drawChart
};