import psutil
import re

# 检查是否有Flask服务器正在运行
def check_flask_processes():
    print("正在检查系统上运行的Flask服务器进程...")
    
    flask_processes = []
    
    # 遍历所有正在运行的进程
    for proc in psutil.process_iter(['pid', 'name', 'cmdline']):
        try:
            proc_info = proc.info
            # 检查是否包含python和flask相关的关键字
            if proc_info['name'] == 'python.exe' or proc_info['name'] == 'pythonw.exe':
                cmdline = ' '.join(proc_info['cmdline']) if proc_info['cmdline'] else ''
                if 'flask' in cmdline.lower() or 'app.py' in cmdline.lower():
                    flask_processes.append({
                        'pid': proc_info['pid'],
                        'name': proc_info['name'],
                        'cmdline': cmdline
                    })
        except (psutil.NoSuchProcess, psutil.AccessDenied, psutil.ZombieProcess):
            pass
    
    if flask_processes:
        print(f"找到 {len(flask_processes)} 个可能的Flask服务器进程：")
        for proc in flask_processes:
            print(f"- PID: {proc['pid']}, 命令行: {proc['cmdline']}")
    else:
        print("没有找到正在运行的Flask服务器进程。")

if __name__ == '__main__':
    check_flask_processes()