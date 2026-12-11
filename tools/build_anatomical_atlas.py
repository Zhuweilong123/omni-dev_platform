"""Rebuild navigation shells from paired pial/white surfaces and MRI-derived lower structures."""
from pathlib import Path
import json, struct
import numpy as np
import nibabel as nib
import vtk
from vtk.util.numpy_support import numpy_to_vtk, vtk_to_numpy, numpy_to_vtkIdTypeArray
ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/".local/anatomy"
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

from scipy.spatial import cKDTree
provenance=json.loads((DATA/'provenance.json').read_text(encoding='utf-8'))
groups=provenance['corticalSegmentation']['labelGroups']
lobes=['frontal','parietal','temporal','occipital']
for side,hemi in [('left','lh'),('right','rh')]:
    p,f=nib.freesurfer.read_geometry(DATA/(hemi+'.pial.T1'))
    labels,_,names=nib.freesurfer.read_annot(DATA/(hemi+'.aparc.annot'))
    curv=nib.freesurfer.read_morph_data(DATA/(hemi+'.curv'))
    lookup={}
    for k,lobe in enumerate(lobes):
        for name in groups[lobe+'-lobe']+(groups['prefrontal-cortex'] if k==0 else []):
            lookup[name]=k
    vertex_labels=np.array([lookup.get(names[i].decode(),-1) if i>=0 else -1 for i in labels])
    valid=vertex_labels>=0
    # Fill unlabeled medial-wall vertices from the nearest annotated vertex.
    vertex_labels[~valid]=vertex_labels[valid][cKDTree(p[valid]).query(p[~valid])[1]]
    points=vtk.vtkPoints(); points.SetData(numpy_to_vtk(p,deep=True))
    cells=vtk.vtkCellArray(); cells.SetData(numpy_to_vtkIdTypeArray(np.arange(0,f.size+1,3,dtype=np.int64),deep=True),numpy_to_vtkIdTypeArray(f.ravel().astype(np.int64),deep=True))
    poly=vtk.vtkPolyData(); poly.SetPoints(points); poly.SetPolys(cells)
    # Suppress reconstruction-scale roughness before decimation, on the complete
    # hemisphere so parcel boundaries cannot drift independently.
    smooth=vtk.vtkWindowedSincPolyDataFilter()
    smooth.SetInputData(poly); smooth.SetNumberOfIterations(12); smooth.SetPassBand(.2)
    smooth.BoundarySmoothingOff(); smooth.FeatureEdgeSmoothingOff(); smooth.NormalizeCoordinatesOn(); smooth.Update()
    refined=smooth.GetOutput()
    refined_points=vtk_to_numpy(refined.GetPoints().GetData()).copy()
    displacement=np.linalg.norm(refined_points-p,axis=1)
    print(hemi,'smoothing displacement mm: RMS',float(np.sqrt(np.mean(displacement**2))),'max',float(displacement.max()))
    assert displacement.max()<2, 'Smoothing moved the anatomical surface too far'
    source_normals=vertex_normals(refined_points,f)
    dec=vtk.vtkDecimatePro(); dec.SetInputData(refined); dec.SetTargetReduction(.25); dec.PreserveTopologyOn(); dec.SplittingOff(); dec.Update()
    out=dec.GetOutput()
    v=vtk_to_numpy(out.GetPoints().GetData()).copy(); faces=vtk_to_numpy(out.GetPolys().GetConnectivityArray()).reshape(-1,3).copy()
    nearest=cKDTree(refined_points).query(v)[1]
    vl=vertex_labels[nearest]
    votes=vl[faces]
    parcel=np.stack([(votes==k).sum(1) for k in range(4)],axis=1).argmax(1)
    normals=source_normals[nearest]
    shade=np.clip(.86-.25*curv[nearest],.67,.98)
    for k,lobe in enumerate(lobes):
        subset=faces[parcel==k]; used,inv=np.unique(subset,return_inverse=True)
        emit(side+'-'+lobe,v[used],inv.reshape(-1,3),shade[used],normals[used])
seg=nib.load(DATA/'aseg.mgz')
values=np.asarray(seg.dataobj)
transform=seg.header.get_vox2ras_tkr()
for name,ids in [('cerebellum',[7,8,46,47]),('brainstem',[16])]:
    volume=np.isin(values,ids).astype('f4')
    image=vtk.vtkImageData(); image.SetDimensions(volume.shape)
    image.GetPointData().SetScalars(numpy_to_vtk(volume.ravel(order='F'),deep=True))
    contour=vtk.vtkFlyingEdges3D(); contour.SetInputData(image); contour.SetValue(0,.5)
    smooth=vtk.vtkWindowedSincPolyDataFilter(); smooth.SetInputConnection(contour.GetOutputPort()); smooth.SetNumberOfIterations(25); smooth.SetPassBand(.04); smooth.NormalizeCoordinatesOn(); smooth.Update()
    poly=smooth.GetOutput()
    v=nib.affines.apply_affine(transform,vtk_to_numpy(poly.GetPoints().GetData()))
    f=vtk_to_numpy(poly.GetPolys().GetConnectivityArray()).reshape(-1,3)
    if np.linalg.det(transform[:3,:3])<0: f=f[:,::-1]
    emit(name,v,f)
doc=dict(asset=dict(version='2.0',generator='Atlas OpenNeuro ds006128 sub-01 DK navigation parcels'),scene=0,scenes=[dict(nodes=list(range(len(nodes))))],nodes=nodes,meshes=meshes,buffers=[dict(byteLength=len(binary))],bufferViews=views,accessors=accessors)
meta=json.dumps(doc,separators=(',',':')).encode(); meta+=b' '*(-len(meta)%4)
out=ROOT/'src/features/atlas/cortex.glb'
out.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(meta)+len(binary))+struct.pack('<I4s',len(meta),b'JSON')+meta+struct.pack('<I4s',len(binary),b'BIN\0')+binary)
print(len(nodes),'regions;',len(binary),'bytes')
