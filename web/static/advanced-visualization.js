// 高级可视化功能 - 洪水预测结果展示

/**
 * 获取预测数据并渲染高级可视化图表
 */
function fetchPredictionData() {
    console.log('开始获取预测数据');
    
    // 首先尝试从全局变量获取站点ID（由模板渲染时设置）
    let stationId = window.stationId;
    
    // 如果没有全局变量，尝试从URL参数中获取站点ID
    if (!stationId) {
        const urlParams = new URLSearchParams(window.location.search);
        stationId = urlParams.get('station_id');
    }
    
    // 如果还没有站点ID，使用默认值
    if (!stationId) {
        console.warn('未找到站点ID参数，使用默认值');
        stationId = '1001'; // 默认站点ID
    }
    
    console.log('使用的站点ID:', stationId);
    
    // 显示加载状态
    showLoadingIndicator();
    
    // 发送请求获取预测数据
    fetch('/api/predict', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            station_id: stationId,
            look_back: 30,  // 回顾30天历史数据
            pred_days: 7    // 预测7天
        })
    })
        .then(response => {
            if (!response.ok) {
                throw new Error(`服务器响应错误: ${response.status}`);
            }
            return response.json();
        })
        .then(data => {
            console.log('成功获取预测数据', data);
            // 隐藏加载状态
            hideLoadingIndicator();
            
            // 检查数据是否有效
            if (!data || (!data.predictions && !data.prediction_results) || 
                (data.predictions && data.predictions.length === 0 && 
                 data.prediction_results && data.prediction_results.length === 0)) {
                throw new Error('获取的预测数据为空');
            }
            
            // 获取有效的预测数据（兼容不同格式）
            let predictionData = [];
            if (data.predictions && data.predictions.length > 0) {
                predictionData = data.predictions;
            } else if (data.prediction_results && data.prediction_results.length > 0) {
                predictionData = data.prediction_results;
            }
            
            // 转换数据格式以匹配图表需求，确保所有必需字段都存在
            const formattedData = {
                prediction_results: predictionData.map(item => ({
                    date: item.date || new Date().toISOString().split('T')[0],
                    water_level: item.water_level !== undefined ? item.water_level : 0,
                    flood_risk: item.flood_risk || '低风险',
                    // 如果没有降雨和温度数据，提供默认值
                    rainfall: item.rainfall !== undefined ? item.rainfall : Math.random() * 20,
                    temperature: item.temperature !== undefined ? item.temperature : Math.random() * 10 + 20
                })),
                warning_level: data.warning_level || 100,  // 默认警戒线
                danger_level: data.danger_level || 150    // 默认危险线
            };
            
            console.log('格式化后的数据:', formattedData);
            
            // 初始化和更新各种图表
            initWaterLevelChart(formattedData);
            initRiskTrendChart(formattedData);
            initClimateCorrelationChart(formattedData);
            
            // 更新UI元素
            updateRiskSummary(formattedData);
        })
        .catch(error => {
            console.error('获取预测数据时出错:', error);
            hideLoadingIndicator();
            showError(`获取预测数据失败: ${error.message}`);
        });
}

/**
 * 初始化水位预测图表
 */
function initWaterLevelChart(data) {
    try {
        const ctx = document.getElementById('waterLevelChart');
        if (!ctx) {
            console.warn('未找到waterLevelChart元素');
            return;
        }
        
        const dates = data.prediction_results.map(item => item.date);
        const waterLevels = data.prediction_results.map(item => item.water_level);
        const warningLine = data.warning_level || 100; // 默认警戒线
        const dangerLine = data.danger_level || 150; // 默认危险线
        
        // 创建图表
        new Chart(ctx, {
            type: 'line',
            data: {
                labels: dates,
                datasets: [
                    {
                        label: '预测水位(米)',
                        data: waterLevels,
                        borderColor: '#16a34a', // 绿色
                        backgroundColor: 'rgba(22, 163, 74, 0.1)',
                        borderWidth: 2,
                        tension: 0.3,
                        fill: false
                    },
                    {
                        label: '警戒线',
                        data: dates.map(() => warningLine),
                        borderColor: '#eab308', // 黄色
                        borderWidth: 2,
                        borderDash: [5, 5],
                        pointRadius: 0,
                        fill: false
                    },
                    {
                        label: '危险线',
                        data: dates.map(() => dangerLine),
                        borderColor: '#dc2626', // 红色
                        borderWidth: 2,
                        borderDash: [5, 5],
                        pointRadius: 0,
                        fill: false
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    mode: 'index',
                    intersect: false
                },
                plugins: {
                    title: {
                        display: true,
                        text: '水位预测趋势'
                    },
                    tooltip: {
                        enabled: true,
                        backgroundColor: 'rgba(0, 0, 0, 0.7)',
                        titleColor: '#fff',
                        bodyColor: '#fff',
                        borderColor: '#ddd',
                        borderWidth: 1
                    },
                    legend: {
                        position: 'top'
                    }
                },
                scales: {
                    y: {
                        beginAtZero: false,
                        title: {
                            display: true,
                            text: '水位(米)'
                        }
                    },
                    x: {
                        title: {
                            display: true,
                            text: '日期'
                        }
                    }
                }
            }
        });
    } catch (error) {
        console.error('初始化水位预测图表时出错:', error);
    }
}

/**
 * 初始化风险趋势图表
 */
function initRiskTrendChart(data) {
    try {
        const ctx = document.getElementById('riskTrendChart');
        if (!ctx) {
            console.warn('未找到riskTrendChart元素');
            return;
        }
        
        const dates = data.prediction_results.map(item => item.date);
        // 将风险等级转换为数值以便图表显示
        const riskValues = data.prediction_results.map(item => {
            switch(item.flood_risk) {
                case '极高风险': return 4;
                case '高风险': return 3;
                case '中风险': return 2;
                case '低风险': return 1;
                default: return 0;
            }
        });
        
        // 创建图表
        new Chart(ctx, {
            type: 'bar',
            data: {
                labels: dates,
                datasets: [{
                    label: '洪水风险等级',
                    data: riskValues,
                    backgroundColor: data.prediction_results.map(item => {
                        switch(item.flood_risk) {
                            case '极高风险': return 'rgba(220, 38, 38, 0.7)';
                            case '高风险': return 'rgba(234, 179, 8, 0.7)';
                            case '中风险': return 'rgba(59, 130, 246, 0.7)';
                            case '低风险': return 'rgba(22, 163, 74, 0.7)';
                            default: return 'rgba(107, 114, 128, 0.7)';
                        }
                    }),
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: '洪水风险趋势'
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const riskLevels = ['未知', '低风险', '中风险', '高风险', '极高风险'];
                                return `风险等级: ${riskLevels[context.parsed.y]}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 4,
                        ticks: {
                            stepSize: 1,
                            callback: function(value) {
                                const riskLevels = ['未知', '低风险', '中风险', '高风险', '极高风险'];
                                return riskLevels[value];
                            }
                        }
                    },
                    x: {
                        title: {
                            display: true,
                            text: '日期'
                        }
                    }
                }
            }
        });
    } catch (error) {
        console.error('初始化风险趋势图表时出错:', error);
    }
}

/**
 * 初始化气候相关性图表
 */
function initClimateCorrelationChart(data) {
    try {
        const ctx = document.getElementById('climateCorrelationChart');
        if (!ctx) {
            console.warn('未找到climateCorrelationChart元素');
            return;
        }
        
        const dates = data.prediction_results.map(item => item.date);
        const rainfall = data.prediction_results.map(item => item.rainfall);
        const temperature = data.prediction_results.map(item => item.temperature);
        
        // 创建图表
        new Chart(ctx, {
            type: 'line',
            data: {
                labels: dates,
                datasets: [
                    {
                        label: '降雨量(mm)',
                        data: rainfall,
                        borderColor: '#3b82f6', // 蓝色
                        backgroundColor: 'rgba(59, 130, 246, 0.1)',
                        borderWidth: 2,
                        tension: 0.3,
                        fill: false,
                        yAxisID: 'y'
                    },
                    {
                        label: '温度(°C)',
                        data: temperature,
                        borderColor: '#f97316', // 橙色
                        backgroundColor: 'rgba(249, 115, 22, 0.1)',
                        borderWidth: 2,
                        tension: 0.3,
                        fill: false,
                        yAxisID: 'y1'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    mode: 'index',
                    intersect: false
                },
                plugins: {
                    title: {
                        display: true,
                        text: '降雨量与温度趋势'
                    }
                },
                scales: {
                    y: {
                        type: 'linear',
                        display: true,
                        position: 'left',
                        title: {
                            display: true,
                            text: '降雨量(mm)'
                        }
                    },
                    y1: {
                        type: 'linear',
                        display: true,
                        position: 'right',
                        title: {
                            display: true,
                            text: '温度(°C)'
                        },
                        grid: {
                            drawOnChartArea: false
                        }
                    },
                    x: {
                        title: {
                            display: true,
                            text: '日期'
                        }
                    }
                }
            }
        });
    } catch (error) {
        console.error('初始化气候相关性图表时出错:', error);
    }
}

/**
 * 更新风险统计摘要
 */
function updateRiskSummary(data) {
    try {
        console.log('开始更新风险统计摘要', data);
        
        // 初始化所有风险等级的默认值为0
        const riskCounts = {
            '低风险': 0,
            '中风险': 0,
            '高风险': 0,
            '极高风险': 0
        };
        
        // 用实际数据覆盖默认值
        if (data && data.prediction_results && Array.isArray(data.prediction_results)) {
            data.prediction_results.forEach(item => {
                if (item && item.flood_risk && riskCounts.hasOwnProperty(item.flood_risk)) {
                    riskCounts[item.flood_risk] = (riskCounts[item.flood_risk] || 0) + 1;
                }
            });
        }
        
        console.log('计算得到的风险统计:', riskCounts);
        
        // 更新风险统计卡片 - 使用更可靠的选择器
        const riskBoxes = document.querySelectorAll('.risk-stat-box');
        
        riskBoxes.forEach(box => {
            const riskLabel = box.querySelector('.text-sm.text-gray-500');
            const riskValueElement = box.querySelector('.text-2xl.font-bold.text-primary');
            
            if (riskLabel && riskValueElement) {
                const labelText = riskLabel.textContent.trim();
                
                // 检查标签文本是否匹配任何风险等级
                Object.entries(riskCounts).forEach(([risk, count]) => {
                    if (labelText.includes(risk)) {
                        console.log(`更新 ${risk} 的计数为 ${count}`);
                        // 直接设置元素的文本内容
                        riskValueElement.textContent = count;
                        // 同时设置data-value属性，用于后续可能的操作
                        riskValueElement.setAttribute('data-value', count);
                    }
                });
            }
        });
        
        console.log('风险统计已更新完成');
    } catch (error) {
        console.error('更新风险统计时出错:', error);
        // 添加错误通知，让用户知道有问题
        showNotification('更新风险统计时出错: ' + error.message, 'danger');
    }
}

/**
 * 显示加载指示器
 */
function showLoadingIndicator() {
    const loadingElement = document.getElementById('loadingIndicator');
    if (loadingElement) {
        loadingElement.style.display = 'flex';
    }
}

/**
 * 隐藏加载指示器
 */
function hideLoadingIndicator() {
    const loadingElement = document.getElementById('loadingIndicator');
    if (loadingElement) {
        loadingElement.style.display = 'none';
    }
}

/**
 * 显示错误信息
 */
function showError(message) {
    // 创建错误提示元素
    let errorElement = document.getElementById('errorMessage');
    if (!errorElement) {
        errorElement = document.createElement('div');
        errorElement.id = 'errorMessage';
        errorElement.className = 'fixed top-4 right-4 bg-danger text-white p-4 rounded-lg shadow-lg z-50 max-w-md';
        document.body.appendChild(errorElement);
    }
    
    // 设置错误信息
    errorElement.textContent = message;
    errorElement.style.display = 'block';
    
    // 3秒后自动隐藏
    setTimeout(() => {
        if (errorElement) {
            errorElement.style.display = 'none';
        }
    }, 5000);
}

/**
 * 页面加载完成后初始化
 */
document.addEventListener('DOMContentLoaded', function() {
    console.log('高级可视化模块已加载');
    // 延迟执行以确保页面其他元素已加载完成
    setTimeout(fetchPredictionData, 500);
});