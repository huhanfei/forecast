from svglib.svglib import svg2rlg
from reportlab.graphics import renderPM
import os

# SVG文件路径和PNG输出路径
svg_files = [
    "static/img/logo.svg",
    "static/img/system_diagram.svg"
]
png_files = [
    "static/img/logo.png",
    "static/img/system_diagram.png"
]

def convert_svg_to_png(svg_path, png_path):
    try:
        # 将SVG转换为ReportLab图形对象
        drawing = svg2rlg(svg_path)
        # 渲染为PNG
        renderPM.drawToFile(drawing, png_path, fmt="PNG")
        print(f"已将 {svg_path} 转换为 {png_path}")
    except Exception as e:
        print(f"转换失败 {svg_path}: {e}")
        # 如果转换失败，创建一个简单的PNG占位图
        create_placeholder_png(png_path)

def create_placeholder_png(png_path):
    try:
        from PIL import Image, ImageDraw, ImageFont
        # 创建一个简单的占位图
        img = Image.new('RGB', (200, 100), color=(13, 110, 253))
        draw = ImageDraw.Draw(img)
        # 尝试设置字体
        try:
            font = ImageFont.truetype("arial.ttf", 16)
        except:
            font = None
        # 添加文本
        draw.text((10, 40), "TimeReasoner", fill=(255, 255, 255), font=font)
        # 保存图片
        img.save(png_path)
        print(f"已创建占位图 {png_path}")
    except Exception as e:
        print(f"创建占位图失败 {png_path}: {e}")

# 主函数
if __name__ == "__main__":
    # 获取当前目录
    current_dir = os.path.dirname(os.path.abspath(__file__))
    
    # 遍历所有文件进行转换
    for svg, png in zip(svg_files, png_files):
        svg_path = os.path.join(current_dir, svg)
        png_path = os.path.join(current_dir, png)
        
        # 检查SVG文件是否存在
        if os.path.exists(svg_path):
            convert_svg_to_png(svg_path, png_path)
        else:
            print(f"SVG文件不存在: {svg_path}")
            create_placeholder_png(png_path)

    print("所有图片处理完成!")