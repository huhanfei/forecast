/**
 * 全屏功能实现
 */

// 等待DOM加载完成
document.addEventListener('DOMContentLoaded', function() {
    // 为水位预测图表添加全屏按钮
    initChartFullscreen();
    
    // 为预测详情表格添加全屏按钮
    initTableFullscreen();
    
    // 监听ESC键退出全屏
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && document.fullscreenElement) {
            exitFullscreen();
        }
    });
});

/**
 * 初始化水位预测图表的全屏功能
 */
function initChartFullscreen() {
    // 找到图表容器
    const chartContainer = document.querySelector('.chart-container');
    if (!chartContainer) return;
    
    // 创建全屏按钮
    const fullscreenBtn = createFullscreenButton();
    
    // 将按钮添加到图表容器
    chartContainer.style.position = 'relative';
    chartContainer.appendChild(fullscreenBtn);
    
    // 为按钮添加点击事件
    fullscreenBtn.addEventListener('click', function() {
        toggleFullscreen(chartContainer);
    });
}

/**
 * 初始化预测详情表格的全屏功能
 */
function initTableFullscreen() {
    // 找到表格容器
    const tableWrapper = document.querySelector('.table-responsive');
    if (!tableWrapper) return;
    
    // 找到表格标题元素
    const tableHeader = tableWrapper.closest('.card').querySelector('.card-header');
    if (!tableHeader) return;
    
    // 创建全屏按钮
    const fullscreenBtn = createFullscreenButton();
    fullscreenBtn.classList.add('table-fullscreen-btn');
    
    // 将按钮添加到表格标题
    tableHeader.appendChild(fullscreenBtn);
    
    // 为按钮添加点击事件
    fullscreenBtn.addEventListener('click', function() {
        toggleFullscreen(tableWrapper);
    });
}

/**
 * 创建全屏按钮
 */
function createFullscreenButton() {
    const btn = document.createElement('button');
    btn.className = 'btn btn-outline-light btn-sm fullscreen-btn';
    btn.innerHTML = '<i class="fa fa-expand"></i>';
    btn.title = '全屏查看';
    return btn;
}

/**
 * 切换全屏模式
 */
function toggleFullscreen(element) {
    if (!document.fullscreenElement) {
        // 进入全屏
        if (element.requestFullscreen) {
            element.requestFullscreen().catch(err => {
                showNotification(`全屏请求失败: ${err.message}`, 'danger');
            });
        } else if (element.mozRequestFullScreen) {
            element.mozRequestFullScreen();
        } else if (element.webkitRequestFullscreen) {
            element.webkitRequestFullscreen();
        } else if (element.msRequestFullscreen) {
            element.msRequestFullscreen();
        }
    } else {
        // 退出全屏
        exitFullscreen();
    }
}

/**
 * 退出全屏模式
 */
function exitFullscreen() {
    if (document.exitFullscreen) {
        document.exitFullscreen();
    } else if (document.mozCancelFullScreen) {
        document.mozCancelFullScreen();
    } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
    } else if (document.msExitFullscreen) {
        document.msExitFullscreen();
    }
}

/**
 * 显示通知消息
 */
function showNotification(message, type = 'info') {
    // 如果页面已有通知功能，使用它
    if (window.FloodPredictionSystem && typeof FloodPredictionSystem.showNotification === 'function') {
        FloodPredictionSystem.showNotification(message, type);
        return;
    }
    
    if (typeof showNotification === 'function') {
        showNotification(message, type);
        return;
    }
    
    // 否则创建一个简单的通知
    const notification = document.createElement('div');
    notification.className = `alert alert-${type} fixed top-5 right-5 z-50 px-4 py-3 rounded shadow-lg`;
    notification.innerHTML = message;
    
    document.body.appendChild(notification);
    
    // 3秒后自动移除
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transition = 'opacity 0.5s ease';
        setTimeout(() => {
            notification.remove();
        }, 500);
    }, 3000);
}