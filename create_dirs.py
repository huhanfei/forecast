import os
import pathlib

# 创建所需的目录结构
dirs_to_create = [
    "d:\\HuaweiMoveData\\Users\\胡涵斐\\Desktop\\TimeReasoner-main\\web\\templates",
    "d:\\HuaweiMoveData\\Users\\胡涵斐\\Desktop\\TimeReasoner-main\\web\\static\\css",
    "d:\\HuaweiMoveData\\Users\\胡涵斐\\Desktop\\TimeReasoner-main\\web\\static\\js"
]

for dir_path in dirs_to_create:
    pathlib.Path(dir_path).mkdir(parents=True, exist_ok=True)
    print(f"目录已创建或已存在: {dir_path}")

print("所有目录创建完成!")