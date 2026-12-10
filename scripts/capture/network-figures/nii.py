# Minimal NIfTI-1 reader (no nibabel here): returns (data array in x,y,z order, 4x4 sform).
import gzip, struct, numpy as np
DT = {2: np.uint8, 4: np.int16, 8: np.int32, 16: np.float32, 64: np.float64, 512: np.uint16, 768: np.uint32, 256: np.int8}
def load(path):
    raw = gzip.open(path).read() if path.endswith('.gz') else open(path, 'rb').read()
    end = '<' if struct.unpack('<i', raw[:4])[0] == 348 else '>'
    dim = struct.unpack(end + '8h', raw[40:56])
    dtype = struct.unpack(end + 'h', raw[70:72])[0]
    vox = struct.unpack(end + 'f', raw[108:112])[0]
    slope, inter = struct.unpack(end + '2f', raw[112:120])
    srow = np.array(struct.unpack(end + '12f', raw[280:328])).reshape(3, 4)
    shape = tuple(d for d in dim[1:dim[0] + 1])
    a = np.frombuffer(raw, dtype=np.dtype(DT[dtype]).newbyteorder(end), count=int(np.prod(shape)), offset=int(vox))
    a = a.reshape(shape, order='F')
    if slope not in (0.0, 1.0) and not np.isnan(slope): a = a * slope + inter
    return a, np.vstack([srow, [0, 0, 0, 1]])
