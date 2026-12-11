"""Rebuild navigation shells from paired pial/white surfaces and MRI-derived lower structures."""
from pathlib import Path
import json, struct
import numpy as np
import nibabel as nib
import vtk
from vtk.util.numpy_support import numpy_to_vtk, vtk_to_numpy, numpy_to_vtkIdTypeArray
ROOT=Path(__file__).resolve().parents[1]
DATA=Path("D:/MNE/Lib/site-packages/nilearn/datasets/data")
binary=bytearray(); views=[]; accessors=[]; meshes=[]; nodes=[]
def attr(a,kind,component):
    a=np.ascontiguousarray(a); offset=len(binary); binary.extend(a.tobytes()); binary.extend(b'\0'*(-len(binary)%4))
    views.append(dict(buffer=0,byteOffset=offset,byteLength=a.nbytes))
    d=dict(bufferView=len(views)-1,componentType=component,count=len(a),type=kind)
    if kind=="VEC3": d.update(min=a.min(0).tolist(),max=a.max(0).tolist())
    accessors.append(d); return len(accessors)-1
def vertex_normals(v,f):
    normals=np.zeros_like(v)
    face=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
    for i in range(3): np.add.at(normals,f[:,i],face)
    return normals/np.maximum(np.linalg.norm(normals,axis=1)[:,None],1e-12)

def emit(name,v,f,shade=None,normals=None):
    # RAS to display axes; reverse winding for the reflection.
    v=((v[:,[1,2,0]]+[18,-14,0])*[1,1,-1]/55).astype('<f4')
    f=f[:,[0,2,1]].astype('<u4')
    normal=np.zeros_like(v); face=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
    for i in range(3): np.add.at(normal,f[:,i],face)
    normal/=np.maximum(np.linalg.norm(normal,axis=1)[:,None],1e-12)
    if normals is not None:
        normal=(normals[:,[1,2,0]]*[1,1,-1]).astype('<f4')
    attrs=dict(POSITION=attr(v,'VEC3',5126),NORMAL=attr(normal,'VEC3',5126))
    if shade is not None: attrs['COLOR_0']=attr(np.repeat(shade[:,None],3,axis=1).astype('<f4'),'VEC3',5126)
    nodes.append(dict(name=name,mesh=len(meshes)))
    meshes.append(dict(primitives=[dict(attributes=attrs,indices=attr(f.ravel(),'SCALAR',5125))]))
for side in ['left','right']:
    p,f=nib.load(DATA/'fsaverage5'/f'pial_{side}.gii.gz').agg_data()
    w,_=nib.load(DATA/'fsaverage5'/f'white_{side}.gii.gz').agg_data()
    sulc=nib.load(DATA/'fsaverage5'/f'sulc_{side}.gii.gz').agg_data()
    def refine(vertices, faces, values):
        pts=vtk.vtkPoints(); pts.SetData(numpy_to_vtk(vertices,deep=True))
        cells=vtk.vtkCellArray(); cells.SetData(numpy_to_vtkIdTypeArray(np.arange(0,faces.size+1,3,dtype=np.int64),deep=True),numpy_to_vtkIdTypeArray(faces.ravel().astype(np.int64),deep=True))
        poly=vtk.vtkPolyData(); poly.SetPoints(pts); poly.SetPolys(cells)
        val=numpy_to_vtk(values,deep=True); val.SetName('depth'); poly.GetPointData().AddArray(val)
        sub=vtk.vtkLoopSubdivisionFilter(); sub.SetInputData(poly); sub.SetNumberOfSubdivisions(1); sub.Update()
        out=sub.GetOutput()
        return vtk_to_numpy(out.GetPoints().GetData()).copy(),vtk_to_numpy(out.GetPolys().GetConnectivityArray()).reshape(-1,3).copy(),vtk_to_numpy(out.GetPointData().GetArray('depth')).copy()
    w,_,_=refine(w,f,sulc)
    p,f,sulc=refine(p,f,sulc)
    # Shared surface normals prevent lighting seams at navigation boundaries.
    surface_normals=np.concatenate([vertex_normals(p,f),-vertex_normals(w,f)])
    c=p[f].mean(1); x,y,z=c.T
    # Navigation parcels, not atlas-labelled anatomical segmentation.
    labels=np.where(y < -73+.20*(z-12),3,np.where(z < 1+.18*(y+12),2,np.where(y > -12-.40*(z-25),0,1)))
    for k,name in enumerate(['frontal','parietal','temporal','occipital']):
        outer=f[labels==k]; edges=np.concatenate([outer[:,[0,1]],outer[:,[1,2]],outer[:,[2,0]]])
        _,inds,counts=np.unique(np.sort(edges,axis=1),axis=0,return_index=True,return_counts=True)
        edge=edges[inds[counts==1]]; n=len(p)
        wall=np.concatenate([np.column_stack([edge[:,0],edge[:,1],edge[:,1]+n]),np.column_stack([edge[:,0],edge[:,1]+n,edge[:,0]+n])])
        faces=np.concatenate([outer,outer[:,::-1]+n,wall])
        verts=np.concatenate([p,w])
        shade=np.concatenate([np.clip(.83-.10*sulc,.58,.98),np.full(n,.74)])
        used,inv=np.unique(faces,return_inverse=True)
        emit(side+'-'+name,verts[used],inv.reshape(-1,3),shade[used],surface_normals[used])
gm=nib.load(DATA/'mni_icbm152_gm_tal_nlin_sym_09a_converted.nii.gz')
wm=nib.load(DATA/'mni_icbm152_wm_tal_nlin_sym_09a_converted.nii.gz')
density=np.maximum(np.asarray(gm.dataobj),np.asarray(wm.dataobj)).astype(float)/255
x,y,z=np.indices(density.shape); x=x-98; y=y-134; z=z-72
for name,roi in [
    ('cerebellum',(y < -36)&(z < -16)&(z > -64)),
    ('brainstem',(abs(x)<17)&(y > -43)&(y < -10)&(z < -17)&(z > -65))
]:
    volume=np.where(roi,density,0).astype('f4')
    image=vtk.vtkImageData(); image.SetDimensions(volume.shape); image.SetOrigin(-98,-134,-72)
    image.GetPointData().SetScalars(numpy_to_vtk(volume.ravel(order='F'),deep=True))
    contour=vtk.vtkFlyingEdges3D(); contour.SetInputData(image); contour.SetValue(0,.35)
    connected=vtk.vtkPolyDataConnectivityFilter(); connected.SetInputConnection(contour.GetOutputPort()); connected.SetExtractionModeToLargestRegion()
    smooth=vtk.vtkWindowedSincPolyDataFilter(); smooth.SetInputConnection(connected.GetOutputPort()); smooth.SetNumberOfIterations(16); smooth.SetPassBand(.08); smooth.BoundarySmoothingOff(); smooth.Update()
    poly=smooth.GetOutput(); v=vtk_to_numpy(poly.GetPoints().GetData()); f=vtk_to_numpy(poly.GetPolys().GetConnectivityArray()).reshape(-1,3)
    emit(name,v,f)
doc=dict(asset=dict(version='2.0',generator='Atlas paired cortical shells + MNI MRI navigation surfaces'),scene=0,scenes=[dict(nodes=list(range(len(nodes))))],nodes=nodes,meshes=meshes,buffers=[dict(byteLength=len(binary))],bufferViews=views,accessors=accessors)
meta=json.dumps(doc,separators=(',',':')).encode(); meta+=b' '*(-len(meta)%4)
out=ROOT/'src/features/atlas/cortex.glb'
out.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(meta)+len(binary))+struct.pack('<I4s',len(meta),b'JSON')+meta+struct.pack('<I4s',len(binary),b'BIN\0')+binary)
print(len(nodes),'regions;',len(binary),'bytes')
