/**
 * TimeReasoner洪水预测系统 - 前端交互脚本
 */

// 等待DOM加载完成
document.addEventListener('DOMContentLoaded', function() {
    // 初始化页面加载动画
    initPageLoader();
    
    // 为导航栏添加滚动效果
    initNavbarScroll();
    
    // 平滑滚动到锚点
    initSmoothScroll();
    
    // 文件上传预览增强
    initFileUpload();
    
    // 表单验证和交互增强
    initFormValidation();
    
    // 添加加载动画效果
    initLoadingAnimations();
    
    // 为结果页面添加数据表格的排序功能
    initTableSorting();
    
    // 初始化数据可视化
    initDataVisualization();
    
    // 初始化数据概览动画
    initDataOverviewAnimation();
    
    // 初始化工具提示
    initTooltips();
    
    // 初始化CSV下载功能
    initCSVDownload();
    
    // 添加键盘快捷键支持
    initKeyboardShortcuts();
    
    // 初始化响应式处理
    initResponsiveHandling();
    
    // 初始化返回顶部按钮
    initBackToTop();
    
    // 检查是否已加载高级可视化模块
    if (typeof initAdvancedVisualization !== 'undefined') {
        initAdvancedVisualization();
    }
});

// 页面加载动画
function initPageLoader() {
    // 创建页面加载器
    const loader = document.createElement('div');
    loader.className = 'page-loader';
    loader.innerHTML = `
        <div class="loader-container text-center">
            <div class="loader"></div>
            <p class="mt-4 text-primary font-medium">加载洪水预测系统...</p>
        </div>
    `;
    document.body.appendChild(loader);
    
    // 延迟隐藏加载动画，确保用户体验
    setTimeout(() => {
        loader.classList.add('hidden');
    }, 800);
}

// 导航栏滚动效果
function initNavbarScroll() {
    const navbar = document.querySelector('.navbar');
    if (navbar) {
        window.addEventListener('scroll', function() {
            if (window.scrollY > 50) {
                navbar.classList.add('bg-primary/95', 'backdrop-blur-sm', 'shadow-lg');
                navbar.classList.remove('bg-primary');
                navbar.style.paddingTop = '0.5rem';
                navbar.style.paddingBottom = '0.5rem';
            } else {
                navbar.classList.add('bg-primary');
                navbar.classList.remove('bg-primary/95', 'backdrop-blur-sm', 'shadow-lg');
                navbar.style.paddingTop = '1rem';
                navbar.style.paddingBottom = '1rem';
            }
        });
    }
}

// 平滑滚动到锚点
function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;
            
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                window.scrollTo({
                    top: targetElement.offsetTop - 80, // 减去导航栏高度
                    behavior: 'smooth'
                });
                
                // 为目标元素添加动画效果
                targetElement.classList.add('animate-fade-in');
                setTimeout(() => {
                    targetElement.classList.remove('animate-fade-in');
                }, 1000);
            }
        });
    });
}

// 文件上传预览增强
function initFileUpload() {
    const fileInput = document.getElementById('data_file');
    if (fileInput) {
        fileInput.addEventListener('change', function() {
            const fileName = this.files[0]?.name;
            if (fileName) {
                // 创建文件名称显示元素
                let fileNameDisplay = document.getElementById('file-name-display');
                if (!fileNameDisplay) {
                    fileNameDisplay = document.createElement('div');
                    fileNameDisplay.id = 'file-name-display';
                    fileNameDisplay.className = 'mt-2 alert alert-info animate-fade-in';
                    this.parentNode.appendChild(fileNameDisplay);
                }
                
                // 添加文件信息
                fileNameDisplay.innerHTML = `
                    <div class="d-flex justify-content-between items-center">
                        <span><i class="fas fa-file-csv mr-2"></i>已选择文件: ${fileName}</span>
                        <button type="button" class="btn-close" aria-label="Close"></button>
                    </div>
                    <div class="mt-2 text-sm text-muted">
                        ${this.files[0].size ? `文件大小: ${formatFileSize(this.files[0].size)}` : ''}
                    </div>
                `;
                
                // 添加清除文件按钮事件
                const closeBtn = fileNameDisplay.querySelector('.btn-close');
                closeBtn.addEventListener('click', () => {
                    this.value = '';
                    fileNameDisplay.remove();
                });
                
                // 文件类型验证
                const validExtensions = ['csv', 'xlsx', 'xls'];
                const fileExtension = fileName.split('.').pop().toLowerCase();
                if (!validExtensions.includes(fileExtension)) {
                    fileNameDisplay.classList.remove('alert-info');
                    fileNameDisplay.classList.add('alert-warning');
                    showNotification('警告: 建议上传CSV或Excel文件以获得最佳效果', 'warning');
                }
            }
        });
    }
}

// 表单验证和交互增强
function initFormValidation() {
    const predictForm = document.querySelector('form[action="/predict"]');
    if (predictForm) {
        predictForm.addEventListener('submit', function(e) {
            const stationId = document.getElementById('station_id');
            const days_history = document.getElementById('days_history');
            const days_predict = document.getElementById('days_predict');
            
            let isValid = true;
            let errorMessage = '';
            
            // 验证站点ID
            if (stationId && !stationId.value.trim()) {
                isValid = false;
                errorMessage = '请输入监测站点ID';
                highlightError(stationId);
            }
            
            // 验证历史天数
            if (days_history && (!days_history.value || days_history.value < 1 || days_history.value > 365)) {
                isValid = false;
                errorMessage = '历史天数应在1-365之间';
                highlightError(days_history);
            }
            
            // 验证预测天数
            if (days_predict && (!days_predict.value || days_predict.value < 1 || days_predict.value > 90)) {
                isValid = false;
                errorMessage = '预测天数应在1-90之间';
                highlightError(days_predict);
            }
            
            // 即使验证失败，也只显示通知而不阻止表单提交
            // 这样可以确保请求到达服务器，方便调试
            if (!isValid) {
                showNotification(errorMessage, 'danger');
                // 移除 e.preventDefault() 调用，允许表单提交
            }
            
            // 添加调试信息
            console.log('表单即将提交');
            console.log('站点ID:', stationId ? stationId.value : '未设置');
            console.log('历史天数:', days_history ? days_history.value : '未设置');
            console.log('预测天数:', days_predict ? days_predict.value : '未设置');
        });
        
        // 输入框焦点效果
        const formInputs = predictForm.querySelectorAll('input, select, textarea');
        formInputs.forEach(input => {
            input.addEventListener('focus', function() {
                this.classList.remove('is-invalid');
                const errorElement = this.nextElementSibling;
                if (errorElement && errorElement.classList.contains('invalid-feedback')) {
                    errorElement.remove();
                }
            });
        });
    }
}

// 高亮错误输入框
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

// 添加加载动画效果
function initLoadingAnimations() {
    const submitButtons = document.querySelectorAll('button[type="submit"]');
    submitButtons.forEach(button => {
        button.addEventListener('click', function() {
            this.disabled = true;
            this.innerHTML = '<i class="fa fa-spinner fa-spin"></i> 处理中...';
            
            // 添加按钮加载动画
            this.classList.add('animate-pulse');
        });
    });
}

// 为结果页面添加数据表格的排序功能
function initTableSorting() {
    const predTable = document.querySelector('.table');
    if (predTable) {
        const headers = predTable.querySelectorAll('thead th');
        headers.forEach((header, index) => {
            // 只为数值列添加排序功能
            if (index > 0) { // 跳过日期列
                header.style.cursor = 'pointer';
                header.classList.add('clickable');
                
                // 添加排序图标占位符
                const icon = document.createElement('i');
                icon.className = 'fa fa-sort ml-2';
                header.appendChild(icon);
                
                header.addEventListener('click', function() {
                    sortTable(predTable, index);
                });
            }
        });
    }
}

// 表格排序功能
function sortTable(table, columnIndex) {
    const tbody = table.querySelector('tbody');
    const rows = Array.from(tbody.querySelectorAll('tr'));
    
    // 确定排序方向
    const isAscending = table.getAttribute('data-sort-direction') !== 'desc';
    
    // 显示排序动画
    tbody.style.opacity = '0.6';
    
    // 排序行
    rows.sort((a, b) => {
        const aVal = a.cells[columnIndex].textContent.trim();
        const bVal = b.cells[columnIndex].textContent.trim();
        
        // 尝试数值比较
        const aNum = parseFloat(aVal);
        const bNum = parseFloat(bVal);
        
        if (!isNaN(aNum) && !isNaN(bNum)) {
            return isAscending ? aNum - bNum : bNum - aNum;
        }
        
        // 否则按字符串比较
        return isAscending 
            ? aVal.localeCompare(bVal, 'zh-CN') 
            : bVal.localeCompare(aVal, 'zh-CN');
    });
    
    // 更新表格
    setTimeout(() => {
        rows.forEach(row => tbody.appendChild(row));
        tbody.style.opacity = '1';
        
        // 更新排序方向
        table.setAttribute('data-sort-direction', isAscending ? 'desc' : 'asc');
        
        // 更新排序图标
        const headers = table.querySelectorAll('thead th');
        headers.forEach((header, idx) => {
            const icon = header.querySelector('i');
            if (icon) {
                if (idx === columnIndex) {
                    icon.className = isAscending ? 'fa fa-sort-up ml-2' : 'fa fa-sort-down ml-2';
                } else {
                    icon.className = 'fa fa-sort ml-2';
                }
            }
        });
    }, 300);
}

// 数据可视化初始化
function initDataVisualization() {
    // 如果是结果页面，初始化风险分布图表
    if (document.getElementById('riskDistributionChart')) {
        initRiskDistributionChart();
    }
    
    // 图表悬停交互效果
    const chartContainers = document.querySelectorAll('.chart-container');
    chartContainers.forEach(container => {
        container.addEventListener('mouseenter', function() {
            this.classList.add('shadow-md', 'hover-scale');
        });
        
        container.addEventListener('mouseleave', function() {
            this.classList.remove('shadow-md', 'hover-scale');
        });
    });
}

// 初始化风险分布图表
function initRiskDistributionChart() {
    const ctx = document.getElementById('riskDistributionChart').getContext('2d');
    
    // 获取数据（实际应该从后端获取）
    const riskLabels = ['低风险', '中风险', '高风险', '极高风险'];
    const riskData = [45, 30, 20, 5]; // 示例数据
    const riskColors = ['#198754', '#0dcaf0', '#ffc107', '#dc3545'];
    
    // 只有当Chart.js加载完成时才初始化图表
    if (typeof Chart !== 'undefined') {
        new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: riskLabels,
                datasets: [{
                    data: riskData,
                    backgroundColor: riskColors,
                    borderColor: riskColors,
                    borderWidth: 2,
                    hoverOffset: 10
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'right',
                        labels: {
                            padding: 20,
                            font: {
                                size: 14
                            }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = context.raw || 0;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = Math.round((value / total) * 100);
                                return `${label}: ${percentage}% (${value}天)`;
                            }
                        }
                    }
                },
                animation: {
                    animateScale: true,
                    animateRotate: true,
                    duration: 2000
                },
                cutout: '60%'
            }
        });
    }
}

// 数据概览动画效果
function initDataOverviewAnimation() {
    const statValues = document.querySelectorAll('.stat-value');
    
    // 数字增长动画
    const animateValue = (element, start, end, duration) => {
        let startTimestamp = null;
        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            const value = Math.floor(progress * (end - start) + start);
            element.textContent = value.toLocaleString();
            if (progress < 1) {
                window.requestAnimationFrame(step);
            }
        };
        window.requestAnimationFrame(step);
    };
    
    // 监听滚动，当元素进入视口时开始动画
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const element = entry.target;
                const value = parseInt(element.getAttribute('data-value') || '0');
                animateValue(element, 0, value, 2000);
                observer.unobserve(element);
            }
        });
    }, { threshold: 0.5 });
    
    statValues.forEach(value => {
        observer.observe(value);
    });
}

// 工具提示初始化
function initTooltips() {
    // 为带tooltip属性的元素添加提示
    const tooltipElements = document.querySelectorAll('[data-tooltip]');
    
    tooltipElements.forEach(element => {
        const tooltipText = element.getAttribute('data-tooltip');
        
        // 创建tooltip元素
        const tooltip = document.createElement('div');
        tooltip.className = 'tooltip-text';
        tooltip.textContent = tooltipText;
        
        // 包装元素
        const wrapper = document.createElement('div');
        wrapper.className = 'tooltip-wrapper';
        
        // 移动原始元素到wrapper内
        element.parentNode.insertBefore(wrapper, element);
        wrapper.appendChild(element);
        wrapper.appendChild(tooltip);
    });
}

// CSV下载功能增强
function initCSVDownload() {
    const downloadBtn = document.getElementById('downloadCSV');
    if (downloadBtn) {
        downloadBtn.addEventListener('click', function() {
            // 显示加载状态
            const originalText = this.innerHTML;
            this.innerHTML = '<i class="fas fa-download fa-spin"></i> 准备下载...';
            this.disabled = true;
            
            // 模拟下载准备延迟
            setTimeout(() => {
                // 恢复按钮状态
                this.innerHTML = originalText;
                this.disabled = false;
                
                // 显示下载完成的提示
                showNotification('CSV文件已准备好下载', 'success');
            }, 1000);
        });
    }
}

// 通知提示功能
function showNotification(message, type = 'info') {
    // 创建通知元素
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
}

// 隐藏通知
function hideNotification(notification) {
    notification.style.opacity = '0';
    notification.style.transform = 'translateY(20px)';
    
    setTimeout(() => {
        notification.remove();
    }, 500);
}

// 键盘快捷键支持
function initKeyboardShortcuts() {
    document.addEventListener('keydown', function(e) {
        // Ctrl/Cmd + K: 聚焦到搜索或输入框
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            const searchInput = document.querySelector('input[type="search"]') || 
                               document.querySelector('input[type="text"]') || 
                               document.querySelector('textarea');
            if (searchInput) {
                searchInput.focus();
                showNotification('已聚焦到输入框', 'info');
            }
        }
        
        // Escape: 清除所有输入框
        if (e.key === 'Escape') {
            const inputs = document.querySelectorAll('input, textarea');
            inputs.forEach(input => {
                if (input.type !== 'hidden' && input.type !== 'submit' && input.type !== 'button') {
                    input.value = '';
                }
            });
            showNotification('已清除所有输入', 'info');
        }
    });
}

// 响应式处理
function initResponsiveHandling() {
    // 检测视口大小变化
    const handleResize = () => {
        const isMobile = window.innerWidth < 768;
        
        // 调整表格显示
        const tables = document.querySelectorAll('.table');
        tables.forEach(table => {
            if (isMobile) {
                table.classList.add('table-responsive');
            } else {
                table.classList.remove('table-responsive');
            }
        });
    };
    
    // 初始执行一次
    handleResize();
    
    // 监听窗口大小变化
    window.addEventListener('resize', handleResize);
}

// 格式化文件大小
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// 错误处理和重试机制
function handleApiError(error, retryCallback, maxRetries = 3) {
    console.error('API请求错误:', error);
    
    if (maxRetries > 0) {
        setTimeout(() => {
            console.log(`重试请求，剩余次数: ${maxRetries - 1}`);
            retryCallback(maxRetries - 1);
        }, 1000);
    } else {
        showNotification('请求失败，请稍后重试', 'danger');
    }
}

// 导出功能供其他脚本使用
window.FloodPredictionSystem = {
    showNotification,
    formatFileSize,
    animateValue: (element, start, end, duration) => {
        let startTimestamp = null;
        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            const value = Math.floor(progress * (end - start) + start);
            element.textContent = value.toLocaleString();
            if (progress < 1) {
                window.requestAnimationFrame(step);
            }
        };
        window.requestAnimationFrame(step);
    }
};

// 返回顶部按钮功能实现
function initBackToTop() {
    // 检查返回顶部按钮是否存在
    const backToTopButton = document.getElementById('backToTop');
    if (!backToTopButton) {
        // 如果不存在，创建一个新的按钮
        createBackToTopButton();
        return;
    }
    
    // 添加滚动事件监听
    window.addEventListener('scroll', function() {
        // 当页面滚动超过300px时显示按钮
        if (window.scrollY > 300) {
            backToTopButton.classList.add('visible');
        } else {
            backToTopButton.classList.remove('visible');
        }
    });
    
    // 添加点击事件
    backToTopButton.addEventListener('click', function() {
        // 平滑滚动到页面顶部
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
        
        // 添加点击动画效果
        backToTopButton.classList.add('animate-bounce');
        setTimeout(() => {
            backToTopButton.classList.remove('animate-bounce');
        }, 1000);
    });
}

// 创建返回顶部按钮
function createBackToTopButton() {
    // 检查按钮是否已经存在
    if (document.getElementById('backToTop')) return;
    
    // 创建按钮元素
    const button = document.createElement('button');
    button.id = 'backToTop';
    button.className = 'btn btn-primary rounded-full shadow-lg';
    button.setAttribute('aria-label', '返回顶部');
    
    // 设置按钮样式
    button.style.position = 'fixed';
    button.style.bottom = '2rem';
    button.style.right = '2rem';
    button.style.width = '3rem';
    button.style.height = '3rem';
    button.style.borderRadius = '50%';
    button.style.display = 'flex';
    button.style.alignItems = 'center';
    button.style.justifyContent = 'center';
    button.style.zIndex = '999';
    button.style.opacity = '0';
    button.style.visibility = 'hidden';
    button.style.transition = 'all 0.3s ease';
    
    // 添加图标
    button.innerHTML = '<i class="fas fa-arrow-up"></i>';
    
    // 添加到页面
    document.body.appendChild(button);
    
    // 重新初始化
    initBackToTop();
}