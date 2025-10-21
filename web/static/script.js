/**
 * TimeReasoner洪水预测系统 - 预测请求处理脚本
 */

// 等待DOM加载完成
document.addEventListener('DOMContentLoaded', function() {
    console.log('预测请求处理脚本已加载');
    
    // 获取预测表单
    const predictionForm = document.querySelector('form[action="/predict"]');
    if (predictionForm) {
        console.log('找到了预测表单，添加提交事件监听');
        predictionForm.addEventListener('submit', function(e) {
            console.log('表单提交事件触发');
            
            // 获取当前表单值
            const stationId = document.getElementById('station_id').value;
            const lookBack = document.getElementById('look_back').value;
            const predDays = document.getElementById('pred_days').value;
            console.log('当前表单值:', {stationId, lookBack, predDays});
            
            // 执行表单验证
            const isValid = validatePredictionForm();
            console.log('表单验证结果:', isValid);
            
            if (!isValid) {
                // 如果验证失败，阻止表单默认提交行为
                e.preventDefault();
                console.log('表单验证失败，阻止默认提交行为');
            } else {
                console.log('表单验证通过，显示加载状态并允许表单正常提交');
                // 显示加载状态
                showLoading(true);
                
                // 允许表单默认提交行为，这样可以正常处理文件上传
                // 注意：不再使用API请求，而是使用表单默认的提交方式
                console.log('表单即将提交到:/predict');
                // 不阻止默认提交行为，让表单正常提交
            }
        });
    } else {
        console.warn('未找到预测表单');
    }
    
    // 如果在结果页面，初始化预测结果显示
    if (document.getElementById('predictionResults')) {
        console.log('在结果页面，初始化结果显示');
        initResultDisplay();
    }
});

/**
 * 验证预测表单
 * @returns {boolean} 表单是否验证通过
 */
function validatePredictionForm() {
    const stationId = document.getElementById('station_id');
    const lookBack = document.getElementById('look_back');
    const predDays = document.getElementById('pred_days');
    
    let isValid = true;
    let errorMessage = '';
    
    // 重置所有错误状态
    const inputs = [stationId, lookBack, predDays].filter(el => el);
    inputs.forEach(input => input.classList.remove('is-invalid'));
    
    // 验证站点ID
    if (stationId && !stationId.value.trim()) {
        isValid = false;
        errorMessage = '请输入监测站点ID';
        highlightError(stationId);
    }
    
    // 验证历史天数 - 将字符串转换为数字后再比较
    if (lookBack && (!lookBack.value || parseInt(lookBack.value) < 1 || parseInt(lookBack.value) > 365)) {
        isValid = false;
        errorMessage = '历史天数应在1-365之间';
        highlightError(lookBack);
    }
    
    // 验证预测天数 - 将字符串转换为数字后再比较
    if (predDays && (!predDays.value || parseInt(predDays.value) < 1 || parseInt(predDays.value) > 90)) {
        isValid = false;
        errorMessage = '预测天数应在1-90之间';
        highlightError(predDays);
    }
    
    if (!isValid) {
        // 显示错误通知
        showNotification(errorMessage, 'danger');
        return false;
    }
    
    return true;
}

/**
 * 高亮错误输入框
 * @param {HTMLElement} element - 输入框元素
 */
function highlightError(element) {
    element.classList.add('is-invalid');
    
    // 添加错误提示
    if (!element.nextElementSibling || !element.nextElementSibling.classList.contains('invalid-feedback')) {
        const errorElement = document.createElement('div');
        errorElement.className = 'invalid-feedback';
        errorElement.textContent = '请输入有效值';
        element.parentNode.insertBefore(errorElement, element.nextSibling);
    }
    
    element.focus();
}

/**
 * 初始化结果页面显示
 */
function initResultDisplay() {
    try {
        // 添加一些基本的结果页面交互效果
        console.log('初始化结果页面交互效果');
        
        // 为返回顶部按钮添加事件
        const backToTopButton = document.getElementById('backToTop');
        if (backToTopButton) {
            window.addEventListener('scroll', function() {
                backToTopButton.style.opacity = window.pageYOffset > 300 ? '1' : '0';
            });
        }
        
        // 为下载按钮添加事件
        const downloadBtn = document.getElementById('downloadCSV');
        if (downloadBtn) {
            downloadBtn.addEventListener('click', function() {
                showNotification('准备下载CSV文件...', 'info');
            });
        }
        
        // 尝试从HTML中提取预测结果数据并更新风险统计
        const predictionResults = getPredictionResultsFromHTML();
        if (window.updateRiskSummary) {
            console.log('调用updateRiskSummary函数更新风险统计');
            window.updateRiskSummary({prediction_results: predictionResults});
        }
        
    } catch (error) {
        console.error('初始化结果页面时出错:', error);
        showNotification('加载预测结果时出现错误', 'danger');
    }
}

/**
 * 从HTML表格中提取预测结果数据
 * @returns {Array} 预测结果数组
 */
function getPredictionResultsFromHTML() {
    const results = [];
    const tableRows = document.querySelectorAll('#predictionResults tbody tr');
    
    tableRows.forEach(row => {
        const cells = row.querySelectorAll('td');
        if (cells.length >= 4) {
            const date = cells[0].textContent.trim();
            const waterLevel = parseFloat(cells[1].textContent.trim());
            const floodRisk = cells[2].textContent.trim();
            const rainfall = parseFloat(cells[3].textContent.trim());
            
            results.push({
                date: date,
                water_level: waterLevel,
                flood_risk: floodRisk,
                rainfall: rainfall,
                // 假设温度数据为默认值
                temperature: 25.0
            });
        }
    });
    
    return results;
}

/**
 * 提交预测表单
 * @param {HTMLFormElement} form - 预测表单元素
 */
function submitPredictionForm(form) {
    console.log('准备提交预测表单');
    
    // 显示加载状态
    showLoading(true);
    
    // 表单正常提交，让服务器处理渲染和重定向
    // 不再使用AJAX异步请求，这样服务器返回的结果页面就能正常显示
    form.submit();
}

/**
 * 发送预测请求的函数（用于API调用）
 * @param {Object} formData - 包含预测参数的对象
 * @returns {Promise} 预测请求的Promise
 */
function sendPredictionRequest(formData) {
    console.log('发送预测API请求:', formData);
    
    // 显示加载状态
    showLoading(true);
    
    // 返回一个Promise，处理预测请求
    return new Promise((resolve, reject) => {
        try {
            // 使用fetch API发送JSON数据到/api/predict路由
            fetch('/api/predict', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            })
            .then(response => {
                if (!response.ok) {
                    throw new Error('服务器响应错误');
                }
                return response.json();
            })
            .then(data => {
                console.log('预测API请求成功', data);
                
                // 隐藏加载状态
                showLoading(false);
                
                // 解析成功
                resolve(data);
            })
            .catch(error => {
                console.error('预测API请求失败:', error);
                
                // 隐藏加载状态
                showLoading(false);
                
                // 显示错误通知
                showNotification('预测请求失败: ' + error.message, 'danger');
                
                // 拒绝Promise
                reject(error);
            });
        } catch (error) {
            console.error('预测API请求时发生异常:', error);
            
            // 隐藏加载状态
            showLoading(false);
            
            // 显示错误通知
            showNotification('预测请求失败: ' + error.message, 'danger');
            
            // 拒绝Promise
            reject(error);
        }
    });
}

/**
 * 显示/隐藏加载状态
 * @param {boolean} show - 是否显示加载状态
 */
function showLoading(show) {
    const loader = document.querySelector('.loader-container');
    if (loader) {
        if (show) {
            loader.classList.remove('loader-hidden');
        } else {
            loader.classList.add('loader-hidden');
        }
    }
}

/**
 * 显示通知消息
 * @param {string} message - 通知消息内容
 * @param {string} type - 通知类型：success, info, warning, danger
 */
function showNotification(message, type = 'info') {
    // 创建通知元素
    const notification = document.createElement('div');
    notification.className = `alert alert-${type} fixed-top right-4 mt-4 p-4 shadow-lg z-50 transition-all duration-500 ease-in-out`;
    notification.style.maxWidth = '350px';
    notification.style.right = '1rem';
    notification.style.top = '1rem';
    notification.style.opacity = '0';
    notification.style.transform = 'translateY(-20px)';
    notification.style.position = 'fixed';
    
    notification.innerHTML = `
        <div class="flex items-center justify-between">
            <span>${message}</span>
            <button type="button" class="close-notification ml-2 text-gray-500 hover:text-gray-700">
                <i class="fa fa-times"></i>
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
}

/**
 * 隐藏通知
 * @param {HTMLElement} notification - 要隐藏的通知元素
 */
function hideNotification(notification) {
    notification.style.opacity = '0';
    notification.style.transform = 'translateY(-20px)';
    
    setTimeout(() => {
        notification.remove();
    }, 500);
}

/**
 * 工具函数：格式化日期
 * @param {Date} date - 日期对象
 * @returns {string} 格式化后的日期字符串
 */
function formatDate(date) {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

/**
 * 工具函数：深拷贝对象
 * @param {Object} obj - 要拷贝的对象
 * @returns {Object} 拷贝后的对象
 */
function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
}

// 导出函数，供其他脚本使用
window.FloodPredictionSystem = window.FloodPredictionSystem || {};
window.FloodPredictionSystem.sendPredictionRequest = sendPredictionRequest;
window.FloodPredictionSystem.showNotification = showNotification;
window.FloodPredictionSystem.formatDate = formatDate;
window.FloodPredictionSystem.deepClone = deepClone;