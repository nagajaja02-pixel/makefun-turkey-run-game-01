# Rasterize the real Canvas-command recording with local librsvg/Cairo and encode capped JPEGs.
import ctypes as C
import io
import json
import os
import sys
from PIL import Image
svg = open(sys.argv[1], 'rb').read()
rsvg = C.CDLL('librsvg-2.so.2')
cairo = C.CDLL('libcairo.so.2')
gobject = C.CDLL('libgobject-2.0.so.0')
rsvg.rsvg_handle_new_from_data.argtypes = [C.c_char_p, C.c_size_t, C.c_void_p]
rsvg.rsvg_handle_new_from_data.restype = C.c_void_p
rsvg.rsvg_handle_render_cairo.argtypes = [C.c_void_p, C.c_void_p]
rsvg.rsvg_handle_render_cairo.restype = C.c_int
cairo.cairo_image_surface_create.argtypes = [C.c_int, C.c_int, C.c_int]
cairo.cairo_image_surface_create.restype = C.c_void_p
cairo.cairo_create.argtypes = [C.c_void_p]
cairo.cairo_create.restype = C.c_void_p
cairo.cairo_surface_write_to_png.argtypes = [C.c_void_p, C.c_char_p]
cairo.cairo_destroy.argtypes = [C.c_void_p]
cairo.cairo_surface_destroy.argtypes = [C.c_void_p]
gobject.g_object_unref.argtypes = [C.c_void_p]
handle = rsvg.rsvg_handle_new_from_data(svg, len(svg), None)
if not handle:
    raise RuntimeError('Invalid recorded SVG')
surface = cairo.cairo_image_surface_create(0, 1280, 720)
context = cairo.cairo_create(surface)
if not rsvg.rsvg_handle_render_cairo(handle, context):
    raise RuntimeError('Rasterization failed')
png = sys.argv[1] + '.png'
cairo.cairo_surface_write_to_png(surface, png.encode())
image = Image.open(png).convert('RGB')
for quality in [85, 78, 70, 60]:
    image.save(sys.argv[2], 'JPEG', quality=quality, optimize=True)
    if os.path.getsize(sys.argv[2]) <= 262144:
        break
assert image.size == (1280, 720)
assert os.path.getsize(sys.argv[2]) <= 262144
print(json.dumps({'width':1280,'height':720,'bytes':os.path.getsize(sys.argv[2]),'quality':quality}))
cairo.cairo_destroy(context)
cairo.cairo_surface_destroy(surface)
gobject.g_object_unref(handle)
