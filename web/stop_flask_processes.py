import psutil
import os
import signal

# 终止所有正在运行的Flask服务器进程
def stop_flask_processes():
    print("正在终止系统上运行的所有Flask服务器进程...")
    
    terminated_count = 0
    
    # 遍历所有正在运行的进程
    for proc in psutil.process_iter(['pid', 'name', 'cmdline']):
        try:
            proc_info = proc.info
            # 检查是否包含python和flask相关的关键字
            if proc_info['name'] == 'python.exe' or proc_info['name'] == 'pythonw.exe':
                cmdline = ' '.join(proc_info['cmdline']) if proc_info['cmdline'] else ''
                if 'flask' in cmdline.lower() or 'app.py' in cmdline.lower():
                    print(f"终止进程: PID={proc_info['pid']}, 命令行={cmdline}")
                    # 终止进程
                    os.kill(proc_info['pid'], signal.SIGTERM)
                    terminated_count += 1
        except (psutil.NoSuchProcess, psutil.AccessDenied, psutil.ZombieProcess) as e:
            print(f"处理进程时出错: {e}")
    
    if terminated_count > 0:
        print(f"成功终止了 {terminated_count} 个Flask服务器进程。")
    else:
        print("没有找到可以终止的Flask服务器进程。")

if __name__ == '__main__':
    stop_flask_processes()