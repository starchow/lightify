import os
from PIL import Image, ImageDraw

def create_icon(size):
    # Background: vibrant yellow
    img = Image.new('RGB', (size, size), color=(253, 224, 71)) 
    d = ImageDraw.Draw(img)
    # Sun circle: deeper orange/yellow
    margin = size // 4
    d.ellipse([margin, margin, size-margin, size-margin], fill=(234, 179, 8))
    return img

os.makedirs('icons', exist_ok=True)
create_icon(16).save('icons/icon16.png')
create_icon(48).save('icons/icon48.png')
create_icon(128).save('icons/icon128.png')
print("Icons generated.")
