"""Convert Nilearn fsaverage5 surfaces to a sectioned GLB for the local atlas."""
import argparse
import json
from pathlib import Path
import struct

import nibabel as nib
import numpy as np
import vtk
from vtk.util.numpy_support import numpy_to_vtk, numpy_to_vtkIdTypeArray, vtk_to_numpy


def hemisphere(source, side):
    vertices, faces = nib.load(source / f"pial_{side}.gii.gz").agg_data()
    sulcus = nib.load(source / f"sulc_{side}.gii.gz").agg_data()
    points = vtk.vtkPoints()
    points.SetData(numpy_to_vtk(vertices, deep=True))
    cells = vtk.vtkCellArray()
    cells.SetData(numpy_to_vtkIdTypeArray(np.arange(0, faces.size + 1, 3, dtype=np.int64), deep=True),
                  numpy_to_vtkIdTypeArray(faces.ravel().astype(np.int64), deep=True))
    surface = vtk.vtkPolyData()
    surface.SetPoints(points)
    surface.SetPolys(cells)
    depth = numpy_to_vtk(sulcus, deep=True)
    depth.SetName("depth")
    surface.GetPointData().AddArray(depth)
    smooth = vtk.vtkLoopSubdivisionFilter()
    smooth.SetInputData(surface)
    smooth.SetNumberOfSubdivisions(1)
    smooth.Update()
    return smooth.GetOutput()


def partition(surface, planes):
    collection = vtk.vtkPlaneCollection()
    for origin, normal in planes:
        plane = vtk.vtkPlane()
        plane.SetOrigin(*origin)
        plane.SetNormal(*normal)
        collection.AddItem(plane)
    clip = vtk.vtkClipClosedSurface()
    clip.SetInputData(surface)
    clip.SetClippingPlanes(collection)
    clip.PassPointDataOn()
    clip.Update()
    normals = vtk.vtkPolyDataNormals()
    normals.SetInputConnection(clip.GetOutputPort())
    normals.SetFeatureAngle(55)
    normals.Update()
    return normals.GetOutput()


def export(source, output):
    binary = bytearray()
    views, accessors, meshes, nodes = [], [], [], []

    def attribute(values, kind, component):
        offset = len(binary)
        binary.extend(values.tobytes())
        binary.extend(b"\0" * (-len(binary) % 4))
        views.append(dict(buffer=0, byteOffset=offset, byteLength=values.nbytes))
        entry = dict(bufferView=len(views)-1, componentType=component, count=len(values), type=kind)
        if kind == "VEC3" and component == 5126:
            entry.update(min=values.min(axis=0).tolist(), max=values.max(axis=0).tolist())
        if component == 5121:
            entry["normalized"] = True
        accessors.append(entry)
        return len(accessors)-1

    # Shared cutting planes in RAS millimeters. These are navigation boundaries.
    posterior = ((0, -73, 12), (0, 1, -.20))
    inferior = ((0, -12, 1), (0, -.18, 1))
    anterior = ((0, -12, 25), (0, 1, .40))
    def inverse(plane):
        return plane[0], tuple(-n for n in plane[1])
    cuts = {"occipital": [inverse(posterior)], "temporal": [posterior, inverse(inferior)],
            "frontal": [posterior, inferior, anterior], "parietal": [posterior, inferior, inverse(anterior)]}
    for side in ("left", "right"):
        surface = hemisphere(source, side)
        for lobe, planes in cuts.items():
            piece = partition(surface, planes)
            points = vtk_to_numpy(piece.GetPoints().GetData())
            normals = vtk_to_numpy(piece.GetPointData().GetNormals())
            positions = ((points[:, [1, 2, 0]] + [18, -14, 0]) * [1, 1, -1] / 55).astype("<f4")
            directions = (normals[:, [1, 2, 0]] * [1, 1, -1]).astype("<f4")
            depth = vtk_to_numpy(piece.GetPointData().GetArray("depth"))
            shade = np.clip(.80 - .28 * depth, .38, 1)
            colors = np.repeat((shade * 255).astype("u1")[:, None], 3, axis=1)
            faces = vtk_to_numpy(piece.GetPolys().GetConnectivityArray()).reshape(-1, 3)
            indices = faces[:, [0, 2, 1]].ravel().astype("<u4")
            attrs = {"POSITION": attribute(positions, "VEC3", 5126),
                     "NORMAL": attribute(directions, "VEC3", 5126)}
            rgba = np.column_stack((colors, np.full(len(colors), 255, dtype="u1")))
            attrs["COLOR_0"] = attribute(rgba, "VEC4", 5121)
            name = f"{side}-{lobe}"
            nodes.append(dict(name=name, mesh=len(meshes)))
            meshes.append(dict(primitives=[dict(attributes=attrs, indices=attribute(indices, "SCALAR", 5125))]))
    document = dict(asset=dict(version="2.0", generator="BCI Atlas / Nilearn fsaverage5"),
                    scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes,
                    buffers=[dict(byteLength=len(binary))], bufferViews=views, accessors=accessors)
    metadata = json.dumps(document, separators=(",", ":")).encode()
    metadata += b" " * (-len(metadata) % 4)
    output.write_bytes(struct.pack("<4sII", b"glTF", 2, 28+len(metadata)+len(binary))
                       + struct.pack("<I4s", len(metadata), b"JSON") + metadata
                       + struct.pack("<I4s", len(binary), b"BIN\0") + binary)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    export(args.source, args.output)
