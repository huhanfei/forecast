from flask import Flask, render_template, request, redirect, url_for, flash, jsonify
from flask import Flask, render_template, request, redirect, url_for, flash, jsonify
import pandas as pd
import numpy as np
import json
import os
import matplotlib
matplotlib.use('Agg')  # 使用非交互式后端
import matplotlib.pyplot as plt
import base64
from io import BytesIO
import re
from datetime import datetime, timedelta

# 设置matplotlib中文字体支持
plt.rcParams['font.sans-serif'] = ['SimHei', 'WenQuanYi Micro Hei', 'Heiti TC']  # 用来正常显示中文标签
plt.rcParams['axes.unicode_minus'] = False  # 用来正常显示负号

# 创建Flask应用
app = Flask(__name__)
app.config['SECRET_KEY'] = 'your-secret-key'  # 用于Flash消息

# 配置文件路径 - 使用绝对路径
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_FOLDER = os.path.join(BASE_DIR, 'static/uploads')
STATIONS_FILE = os.path.join(BASE_DIR, 'static/data/stations.json')
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(os.path.dirname(STATIONS_FILE), exist_ok=True)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

# 读取站点信息
def get_stations():
    """读取所有监测站点的信息"""
    if not os.path.exists(STATIONS_FILE):
        # 如果文件不存在，返回默认的站点信息
        return {"1001": "长江武汉站", "1002": "黄河郑州站", "1003": "珠江广州站"}
    
    try:
        with open(STATIONS_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception as e:
        print(f"读取站点信息时出错: {str(e)}")
        return {"1001": "长江武汉站", "1002": "黄河郑州站", "1003": "珠江广州站"}

# 更新站点信息
def update_station_name(station_id, station_name):
    """更新监测站点的名称"""
    stations = get_stations()
    stations[station_id] = station_name
    
    try:
        with open(STATIONS_FILE, 'w', encoding='utf-8') as f:
            json.dump(stations, f, ensure_ascii=False, indent=2)
        return True
    except Exception as e:
        print(f"更新站点信息时出错: {str(e)}")
        return False

# 添加全局请求日志
@app.before_request
def log_request():
    print(f"\n[请求记录]")
    print(f"路径: {request.path}")
    print(f"方法: {request.method}")
    print(f"表单数据: {dict(request.form)}")
    print(f"文件数据: {[file.filename for file in request.files.values()]}")

# 模拟的历史洪水数据生成函数
def generate_flood_data(start_date, days, station_id):
    """生成模拟的洪水数据"""
    dates = [start_date + timedelta(days=i) for i in range(days)]
    
    # 基于站点ID生成不同的模式
    np.random.seed(int(station_id) % 1000)
    
    # 创建季节性模式（假设夏季洪水风险更高）
    seasonal_factor = np.array([0.5 + 0.5 * np.sin(2 * np.pi * (d.month - 6) / 12) for d in dates])
    
    # 创建基础水位数据，添加一些随机波动
    base_water_level = 50 + np.random.normal(0, 5, days)
    
    # 添加一些峰值表示可能的洪水事件
    peaks = np.zeros(days)
    peak_positions = np.random.choice(range(days), size=int(days/10), replace=False)
    peaks[peak_positions] = np.random.uniform(30, 80, len(peak_positions))
    
    # 组合所有因素
    water_level = base_water_level + seasonal_factor * 20 + peaks
    
    # 添加降雨量数据
    rainfall = np.maximum(0, np.random.normal(10, 15, days))
    
    # 添加温度数据 - 修复形状不匹配问题，将Python列表转换为NumPy数组
    temperature = 20 + np.random.normal(5, 8, days) + np.array([5 * np.sin(2 * np.pi * (d.month - 7) / 12) for d in dates])
    
    # 创建DataFrame
    data = pd.DataFrame({
        'date': dates,
        'water_level': water_level,
        'rainfall': rainfall,
        'temperature': temperature
    })
    
    return data

# 简化版的TimeReasoner预测函数
def predict_flood(data, pred_days=7):
    """使用简化的预测逻辑来模拟TimeReasoner的洪水预测"""
    # 获取最近的数据用于分析
    recent_data = data.tail(30).copy()
    
    # 计算趋势
    recent_data['date_ordinal'] = pd.to_datetime(recent_data['date']).map(pd.Timestamp.toordinal)
    
    # 简单线性回归来预测趋势
    from sklearn.linear_model import LinearRegression
    lr = LinearRegression()
    lr.fit(recent_data[['date_ordinal', 'rainfall', 'temperature']], recent_data['water_level'])
    
    # 生成预测日期
    last_date = pd.to_datetime(data['date'].iloc[-1])
    pred_dates = [last_date + timedelta(days=i+1) for i in range(pred_days)]
    
    # 创建预测数据框
    pred_df = pd.DataFrame({
        'date': pred_dates,
        'date_ordinal': [d.toordinal() for d in pred_dates]
    })
    
    # 基于历史数据统计生成降雨量和温度的预测
    # 这里简化处理，实际应该使用更复杂的天气预测
    pred_df['rainfall'] = np.random.normal(
        recent_data['rainfall'].mean(), 
        recent_data['rainfall'].std(), 
        pred_days
    )
    pred_df['temperature'] = np.random.normal(
        recent_data['temperature'].mean(), 
        recent_data['temperature'].std(), 
        pred_days
    )
    
    # 预测水位
    pred_df['water_level'] = lr.predict(pred_df[['date_ordinal', 'rainfall', 'temperature']])
    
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
def generate_plot(data, predictions):
    """生成包含历史数据和预测数据的图表"""
    # 增加图表尺寸，使其能完整显示所有内容
    plt.figure(figsize=(15, 8))
    
    # 增加图表分辨率
    plt.rcParams['figure.dpi'] = 100
    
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
    plt.axhline(y=90, color='orange', linestyle='--', label='洪水警戒线 (90)')
    plt.axhline(y=110, color='red', linestyle='--', label='严重洪水线 (110)')
    
    plt.title('水位历史数据与洪水预测')
    plt.xlabel('日期')
    plt.ylabel('水位 (米)')
    plt.legend()
    plt.grid(True)
    plt.xticks(rotation=45)
    # 调整布局以确保所有标签都能显示
    plt.subplots_adjust(left=0.08, right=0.98, top=0.93, bottom=0.15)
    
    # 将图表转换为base64编码的字符串，增加DPI以提高分辨率
    buffer = BytesIO()
    plt.savefig(buffer, format='png', dpi=100, bbox_inches='tight')
    buffer.seek(0)
    image_png = buffer.getvalue()
    buffer.close()
    
    plt.close()
    
    return base64.b64encode(image_png).decode('utf-8')

# 首页路由
@app.route('/')
def index():
    return render_template('index.html')

# 预测路由
@app.route('/predict', methods=['POST'])
def predict():
    try:
        # 添加详细的请求日志
        print("\n收到预测请求:")
        print(f"请求方法: {request.method}")
        print(f"表单数据: {dict(request.form)}")
        print(f"文件数据: {[file.filename for file in request.files.values()]}")
        
        # 获取表单数据
        station_id = request.form.get('station_id', '1001')
        look_back = int(request.form.get('look_back', '90'))
        pred_days = int(request.form.get('pred_days', '7'))
        
        print(f"解析的参数: station_id={station_id}, look_back={look_back}, pred_days={pred_days}")
        
        # 检查是否上传了数据文件
        if 'data_file' in request.files and request.files['data_file'].filename != '':
            file = request.files['data_file']
            # 保存上传的文件
            filepath = os.path.join(app.config['UPLOAD_FOLDER'], file.filename)
            file.save(filepath)
            
            # 尝试多种编码读取CSV文件
            encodings = ['utf-8', 'gbk', 'gb2312', 'cp936']
            data = None
            
            for encoding in encodings:
                try:
                    data = pd.read_csv(filepath, encoding=encoding)
                    print(f"成功使用{encoding}编码读取文件")
                    break
                except UnicodeDecodeError:
                    continue
                except Exception as e:
                    print(f"使用{encoding}编码读取文件时出错: {str(e)}")
                    continue
            
            if data is None:
                raise ValueError("无法读取CSV文件，请检查文件格式和编码")
            
            # 列名映射 - 处理中文列名
            column_mapping = {
                '时间': 'date',
                '日期': 'date',
                '水位（m）': 'water_level',
                '水位(m)': 'water_level',
                '水位(米)': 'water_level',  # 新增支持'水位(米)'列名
                '水位': 'water_level',
                '雨量（mm）': 'rainfall',
                '降雨量(mm)': 'rainfall',
                '降雨量(毫米)': 'rainfall',  # 新增支持'降雨量(毫米)'列名
                '降雨量': 'rainfall',
                '雨量': 'rainfall',
                '温度': 'temperature',
                '气温': 'temperature'
            }
            
            # 重命名列名
            data.rename(columns=lambda x: column_mapping.get(x.strip(), x), inplace=True)
            
            # 确保必要的列存在
            required_columns = ['date', 'water_level']
            for col in required_columns:
                if col not in data.columns:
                    raise ValueError(f"CSV文件中未找到必要的'{col}'列")
            
            # 确保日期格式正确
            try:
                data['date'] = pd.to_datetime(data['date'])
            except Exception:
                raise ValueError("日期列格式不正确，请确保日期格式为标准格式")
            
            # 处理缺失值
            if 'rainfall' in data.columns:
                # 转换为数值类型
                data['rainfall'] = pd.to_numeric(data['rainfall'], errors='coerce')
                # 用平均值填充缺失值
                if data['rainfall'].isna().any():
                    rain_mean = data['rainfall'].mean()
                    data['rainfall'] = data['rainfall'].fillna(rain_mean)
            else:
                # 如果没有降雨量列，创建一个默认值列
                print("注意：CSV文件中未找到降雨量列，将使用默认值10.0")
                data['rainfall'] = 10.0
            
            # 如果没有温度列，创建一个模拟的温度列
            if 'temperature' not in data.columns:
                print("注意：CSV文件中未找到温度列，将使用模拟数据")
                # 生成基于日期的合理温度数据，范围15-35度
                np.random.seed(42)  # 固定随机种子以确保结果可复现
                base_temp = 25  # 基础温度
                # 根据季节调整温度（假设数据是6-9月的夏季数据）
                seasonal_factor = 5
                # 增加一些随机波动
                random_variation = np.random.normal(0, 3, len(data))
                data['temperature'] = base_temp + seasonal_factor + random_variation
            else:
                # 转换温度列为数值类型并处理缺失值
                data['temperature'] = pd.to_numeric(data['temperature'], errors='coerce')
                if data['temperature'].isna().any():
                    temp_mean = data['temperature'].mean()
                    data['temperature'] = data['temperature'].fillna(temp_mean)
            
            # 只使用最近的look_back天数据
            data = data.sort_values('date').tail(look_back)
            
        else:
            # 如果没有上传文件，生成模拟数据
            end_date = datetime.now()
            start_date = end_date - timedelta(days=look_back)
            data = generate_flood_data(start_date, look_back, station_id)
        
        # 进行预测
        predictions = predict_flood(data, pred_days)
        
        # 生成图表
        plot_data = generate_plot(data, predictions)
        
        # 准备预测结果数据
        prediction_results = []
        for _, row in predictions.iterrows():
            prediction_results.append({
                'date': row['date'].strftime('%Y-%m-%d'),
                'water_level': round(row['water_level'], 2),
                'flood_risk': row['flood_risk'],
                'rainfall': round(row['rainfall'], 2),
                'temperature': round(row['temperature'], 2)
            })
        
        # 获取风险统计，并确保包含所有风险等级
        risk_counts = {
            '低风险': 0,
            '中风险': 0,
            '高风险': 0,
            '极高风险': 0
        }
        
        # 将实际统计数据合并到字典中
        actual_counts = predictions['flood_risk'].value_counts().to_dict()
        for risk_level, count in actual_counts.items():
            if risk_level in risk_counts:
                risk_counts[risk_level] = count
        
        # 找出最高风险日期
        max_risk_date = predictions.loc[predictions['water_level'].idxmax()]
        
        # 获取站点名称
        stations = get_stations()
        station_name = stations.get(station_id, '未知站点')
        
        return render_template(
            'results.html',
            plot_data=plot_data,
            prediction_results=prediction_results,
            risk_counts=risk_counts,
            max_risk_date=max_risk_date['date'].strftime('%Y-%m-%d'),
            max_risk_level=round(max_risk_date['water_level'], 2),
            max_risk_category=max_risk_date['flood_risk'],
            station_id=station_id,
            station_name=station_name
        )
    
    except ValueError as ve:
        # 记录值错误日志
        app.logger.error(f'值错误: {str(ve)}')
        flash(f'输入参数错误: {str(ve)}')
        return redirect(url_for('index'))
    except Exception as e:
        # 记录其他错误日志
        app.logger.error(f'预测过程中发生错误: {str(e)}')
        flash(f'预测过程中发生错误: {str(e)}')
        return redirect(url_for('index'))

# 数据可视化路由
@app.route('/visualize', methods=['POST'])
def visualize():
    try:
        # 这里可以添加更高级的数据可视化功能
        return jsonify({'status': 'success', 'message': '可视化功能开发中'})
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)})

# API路由 - 用于前端AJAX请求
@app.route('/api/predict', methods=['POST'])
def api_predict():
    try:
        data = request.get_json()
        station_id = data.get('station_id', '1001')
        look_back = data.get('look_back', 90)
        pred_days = data.get('pred_days', 7)
        
        # 生成模拟数据
        end_date = datetime.now()
        start_date = end_date - timedelta(days=look_back)
        history_data = generate_flood_data(start_date, look_back, station_id)
        
        # 进行预测
        predictions = predict_flood(history_data, pred_days)
        
        # 准备返回数据
        result = {
            'historical': history_data[['date', 'water_level', 'rainfall', 'temperature']].to_dict('records'),
            'predictions': predictions[['date', 'water_level', 'water_level_lower', 'water_level_upper', 'flood_risk']].to_dict('records')
        }
        
        # 格式化日期
        for record in result['historical']:
            record['date'] = record['date'].strftime('%Y-%m-%d')
        
        for record in result['predictions']:
            record['date'] = record['date'].strftime('%Y-%m-%d')
        
        return jsonify(result)
    
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)})

# 获取所有站点的API路由
@app.route('/api/stations', methods=['GET'])
def get_stations_api():
    try:
        stations = get_stations()
        return jsonify({'status': 'success', 'stations': stations})
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)})

# 更新站点名称的API路由
@app.route('/api/stations/update', methods=['POST'])
def update_station_api():
    try:
        data = request.get_json()
        station_id = data.get('station_id')
        station_name = data.get('station_name')
        
        if not station_id or not station_name:
            return jsonify({'status': 'error', 'message': '站点ID和站点名称不能为空'})
        
        success = update_station_name(station_id, station_name)
        if success:
            return jsonify({'status': 'success', 'message': '站点名称更新成功'})
        else:
            return jsonify({'status': 'error', 'message': '站点名称更新失败'})
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)})

# 站点管理页面路由
@app.route('/stations')
def stations_management():
    try:
        stations = get_stations()
        return render_template('stations.html', stations=stations)
    except Exception as e:
        flash(f'加载站点管理页面时出错: {str(e)}')
        return redirect(url_for('index'))

# 捕获Vite相关请求，用于调试
@app.route('/@vite/client')
@app.route('/vite.svg')
def handle_vite_request():
    print("收到Vite相关请求，客户端IP:", request.remote_addr)
    print("请求头:", request.headers)
    # 返回一个空响应，避免404错误
    return '', 204

# 主程序入口
if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)