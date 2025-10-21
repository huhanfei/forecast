import csv
import pandas as pd
import numpy as np
import os
from datetime import datetime

# 设置中文字体支持
import matplotlib.pyplot as plt
plt.rcParams["font.family"] = ["SimHei", "WenQuanYi Micro Hei", "Heiti TC"]

def fix_csv_format(input_file, output_file):
    """
    修复CSV文件格式，解决编码问题并优化数据结构
    """
    try:
        # 尝试使用不同的编码读取文件
        encodings = ['utf-8', 'gbk', 'gb2312', 'ansi']
        df = None
        
        for encoding in encodings:
            try:
                # 读取CSV文件
                df = pd.read_csv(input_file, encoding=encoding)
                # 检查列名是否有乱码
                if any('��' in col for col in df.columns):
                    continue  # 如果有乱码，尝试下一个编码
                break  # 成功读取且无乱码
            except UnicodeDecodeError:
                continue
        
        # 如果所有编码都失败，使用默认方式读取并修复
        if df is None:
            df = pd.read_csv(input_file, encoding='latin1')
            
        # 修复列名
        df.columns = ['时间', '水位(米)', '入库流量(立方米/秒)', '出库流量(立方米/秒)', '降雨量(毫米)', '备注']
        
        # 清理数据中的空格
        for col in df.columns:
            if df[col].dtype == 'object':
                df[col] = df[col].str.strip()
        
        # 标准化日期时间格式
        try:
            df['时间'] = pd.to_datetime(df['时间'])
            # 将时间列格式化为标准格式
            df['时间'] = df['时间'].dt.strftime('%Y-%m-%d %H:%M:%S')
        except:
            # 如果日期解析失败，保持原有格式
            pass
        
        # 清理数值列中的非数字字符
        numeric_columns = ['水位(米)', '入库流量(立方米/秒)', '出库流量(立方米/秒)', '降雨量(毫米)']
        for col in numeric_columns:
            # 替换空字符串为NaN
            df[col] = df[col].replace('', np.nan)
            # 尝试转换为数值类型
            try:
                df[col] = pd.to_numeric(df[col], errors='coerce')
            except:
                pass
        
        # 保存修复后的文件
        df.to_csv(output_file, index=False, encoding='utf-8-sig')
        
        print(f"CSV文件格式修复成功！\n输入文件: {input_file}\n输出文件: {output_file}")
        print(f"文件包含 {len(df)} 行数据")
        print(f"列信息: {', '.join(df.columns)}")
        
    except Exception as e:
        print(f"处理CSV文件时出错: {str(e)}")

if __name__ == "__main__":
    # 定义输入和输出文件路径
    input_file = "d:/HuaweiMoveData/Users/胡涵斐/Desktop/1/2023年青山水库水位信息.csv"
    output_file = "d:/HuaweiMoveData/Users/胡涵斐/Desktop/1/2023年青山水库水位信息_修复版.csv"
    
    # 检查输入文件是否存在
    if os.path.exists(input_file):
        fix_csv_format(input_file, output_file)
    else:
        print(f"错误: 找不到输入文件 '{input_file}'")