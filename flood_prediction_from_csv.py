import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import matplotlib.pyplot as plt
from sklearn.linear_model import LinearRegression
import os

# 设置中文显示
plt.rcParams['font.sans-serif'] = ['SimHei']  # 用来正常显示中文标签
plt.rcParams['axes.unicode_minus'] = False  # 用来正常显示负号

# 读取CSV文件
def load_csv_data(file_path):
    """读取CSV数据文件并进行预处理"""
    try:
        # 尝试不同的编码读取CSV文件
        encodings = ['utf-8', 'gbk', 'gb2312', 'cp936']
        data = None
        
        for encoding in encodings:
            try:
                data = pd.read_csv(file_path, encoding=encoding)
                print(f"成功使用编码 '{encoding}' 读取文件")
                break
            except UnicodeDecodeError:
                continue
                
        if data is None:
            raise ValueError("无法使用任何支持的编码读取文件")
        
        # 显示原始数据的列名，用于调试
        print("原始数据列名:", data.columns.tolist())
        
        # 尝试处理可能的编码问题（如果列名显示不正确）
        # 重命名列，使其符合预测函数的要求
        # 根据实际CSV文件的列名进行映射
        column_mapping = {
            '时间': 'date',  # 时间
            '水位（m）': 'water_level',  # 水位
            '雨量（mm）': 'rainfall',  # 降雨量
            # 尝试根据常见的温度列名进行映射
            '温度': 'temperature',  # 温度
            '气温': 'temperature'  # 气温
        }
        
        # 重命名匹配的列
        for old_col, new_col in column_mapping.items():
            if old_col in data.columns:
                data = data.rename(columns={old_col: new_col})
                print(f"已将列 '{old_col}' 重命名为 '{new_col}'")
        
        # 如果没有温度列，创建一个模拟的温度列（基于实际应用场景的平均值）
        if 'temperature' not in data.columns:
            print("注意：CSV文件中未找到温度列，将使用模拟数据")
            data['temperature'] = 20 + np.random.normal(5, 8, len(data))
        
        # 确保date列是datetime类型
        if 'date' in data.columns:
            data['date'] = pd.to_datetime(data['date'])
            print(f"数据加载成功，共 {len(data)} 条记录")
        else:
            raise ValueError("CSV文件中未找到日期列")
        
        # 只保留需要的列
        required_columns = ['date', 'water_level', 'rainfall', 'temperature']
        available_columns = [col for col in required_columns if col in data.columns]
        data = data[available_columns]
        
        # 处理缺失值
        # 首先删除date和water_level列中的缺失值
        data = data.dropna(subset=['date', 'water_level'])
        
        # 对于其他数值列，用平均值填充缺失值
        for col in ['rainfall', 'temperature']:
            if col in data.columns:
                data[col] = pd.to_numeric(data[col], errors='coerce')  # 转换为数值类型，错误值转为NaN
                if data[col].isna().any():
                    mean_val = data[col].mean()
                    data[col] = data[col].fillna(mean_val)
                    print(f"已用平均值 {mean_val:.2f} 填充 '{col}' 列的缺失值")
        
        print(f"处理后的数据量: {len(data)} 条记录")
        
        return data
    except Exception as e:
        print(f"读取CSV文件时出错: {str(e)}")
        raise

# 简化版的TimeReasoner预测函数
def predict_flood(data, pred_days=7):
    """使用简化的预测逻辑来模拟TimeReasoner的洪水预测"""
    # 获取最近的数据用于分析
    recent_data = data.tail(30).copy()
    
    # 计算趋势
    recent_data['date_ordinal'] = pd.to_datetime(recent_data['date']).map(pd.Timestamp.toordinal)
    
    # 准备特征列
    feature_columns = ['date_ordinal']
    if 'rainfall' in recent_data.columns:
        feature_columns.append('rainfall')
    if 'temperature' in recent_data.columns:
        feature_columns.append('temperature')
    
    # 简单线性回归来预测趋势
    lr = LinearRegression()
    lr.fit(recent_data[feature_columns], recent_data['water_level'])
    
    # 生成预测日期
    last_date = pd.to_datetime(data['date'].iloc[-1])
    pred_dates = [last_date + timedelta(days=i+1) for i in range(pred_days)]
    
    # 创建预测数据框
    pred_df = pd.DataFrame({
        'date': pred_dates,
        'date_ordinal': [d.toordinal() for d in pred_dates]
    })
    
    # 基于历史数据统计生成降雨量和温度的预测
    if 'rainfall' in recent_data.columns:
        pred_df['rainfall'] = np.random.normal(
            recent_data['rainfall'].mean(), 
            recent_data['rainfall'].std(), 
            pred_days
        )
    
    if 'temperature' in recent_data.columns:
        pred_df['temperature'] = np.random.normal(
            recent_data['temperature'].mean(), 
            recent_data['temperature'].std(), 
            pred_days
        )
    
    # 预测水位
    pred_df['water_level'] = lr.predict(pred_df[feature_columns])
    
    # 添加置信区间（简化为固定百分比）
    uncertainty = recent_data['water_level'].std() * 0.5
    pred_df['water_level_upper'] = pred_df['water_level'] + uncertainty
    pred_df['water_level_lower'] = pred_df['water_level'] - uncertainty
    
    # 预测洪水风险级别
    def get_flood_risk(level):
        if level < 70:
            return "低风险"
        elif level < 90:
            return "中风险"
        elif level < 110:
            return "高风险"
        else:
            return "极高风险"
    
    pred_df['flood_risk'] = pred_df['water_level'].apply(get_flood_risk)
    
    return pred_df

# 生成水位和预测图表
def generate_plot(data, predictions, output_file='flood_prediction.png'):
    """生成包含历史数据和预测数据的图表"""
    plt.figure(figsize=(12, 6))
    
    # 绘制历史水位数据
    plt.plot(data['date'], data['water_level'], 'b-', label='历史水位')
    
    # 绘制预测数据
    plt.plot(predictions['date'], predictions['water_level'], 'r-', label='预测水位')
    
    # 绘制置信区间
    plt.fill_between(
        predictions['date'], 
        predictions['water_level_lower'], 
        predictions['water_level_upper'], 
        color='r', 
        alpha=0.2,
        label='预测置信区间'
    )
    
    # 添加警戒线
    # 注意：这里的警戒线值可能需要根据实际水库情况调整
    # 从提供的数据看，水位值较低，所以调整警戒线
    max_water_level = data['water_level'].max()
    warning_level = max_water_level * 1.2  # 警戒线设为历史最高水位的1.2倍
    danger_level = max_water_level * 1.5   # 危险线设为历史最高水位的1.5倍
    
    plt.axhline(y=warning_level, color='orange', linestyle='--', label=f'洪水警戒线 ({warning_level:.1f})')
    plt.axhline(y=danger_level, color='red', linestyle='--', label=f'严重洪水线 ({danger_level:.1f})')
    
    plt.title('水位历史数据与洪水预测')
    plt.xlabel('日期')
    plt.ylabel('水位 (米)')
    plt.legend()
    plt.grid(True)
    plt.xticks(rotation=45)
    plt.tight_layout()
    
    # 保存图表
    plt.savefig(output_file, dpi=300)
    print(f"图表已保存至: {output_file}")
    
    plt.close()

# 主函数
def main():
    # CSV文件路径
    csv_file = r'd:\HuaweiMoveData\Users\胡涵斐\Desktop\1\2023年青山水库水位信息.csv'
    
    # 检查文件是否存在
    if not os.path.exists(csv_file):
        print(f"错误：文件 {csv_file} 不存在")
        return
    
    try:
        # 加载数据
        data = load_csv_data(csv_file)
        
        # 进行预测（预测未来7天）
        pred_days = 7
        predictions = predict_flood(data, pred_days)
        
        # 生成图表
        generate_plot(data, predictions)
        
        # 输出预测结果
        print("\n===== 洪水预测结果 ====")
        print(f"基于历史数据: {len(data)} 条记录")
        print(f"预测未来: {pred_days} 天")
        print("\n详细预测结果:")
        
        # 显示预测结果表格
        for _, row in predictions.iterrows():
            print(f"日期: {row['date'].strftime('%Y-%m-%d')}, "
                  f"预测水位: {row['water_level']:.2f}米, "
                  f"风险等级: {row['flood_risk']}")
        
        # 统计风险等级
        risk_counts = predictions['flood_risk'].value_counts()
        print("\n风险等级统计:")
        for risk, count in risk_counts.items():
            print(f"{risk}: {count}天")
        
        # 找出最高风险日期
        max_risk_date = predictions.loc[predictions['water_level'].idxmax()]
        print(f"\n最高风险日期: {max_risk_date['date'].strftime('%Y-%m-%d')}")
        print(f"最高预测水位: {max_risk_date['water_level']:.2f}米")
        print(f"风险等级: {max_risk_date['flood_risk']}")
        
    except Exception as e:
        print(f"执行过程中出错: {str(e)}")

if __name__ == '__main__':
    main()