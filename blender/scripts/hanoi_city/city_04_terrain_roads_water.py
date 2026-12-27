"""city_04_terrain_roads_water.py — 320x220m coastal peninsula, roads, NW roundabout, lotus lake & white-sand beach.
100% NON-DESTRUCTIVE: zero overlap with Core Campus slab tt.33989 (X∈[-37..33], Y∈[-22..22]) or South Marina bay."""
import math
import bpy
import bmesh
from city_01_materials import (
    ensure_collection,
    make_beveled_box,
    make_cylinder,
    make_beam,
    _finish_mesh,
)


def _fresh_col(name: str, parent):
    old = bpy.data.collections.get(name)
    if old is not None:
        for ob in list(old.objects):
            me = ob.data
            bpy.data.objects.remove(ob, do_unlink=True)
            if me and me.users == 0 and isinstance(me, bpy.types.Mesh):
                bpy.data.meshes.remove(me)
        bpy.data.collections.remove(old)
    return ensure_collection(name, parent)


def _make_disc(name, col, radius, z, mat, cx=0.0, cy=0.0, segs=48, ry_scale=1.0, thickness=0.0):
    bm = bmesh.new()
    verts_top = []
    for i in range(segs):
        a = (i / segs) * math.tau
        verts_top.append(bm.verts.new((cx + math.cos(a) * radius, cy + math.sin(a) * radius * ry_scale, z)))
    bm.faces.new(verts_top)
    if thickness > 0.0:
        verts_bot = [bm.verts.new((v.co.x, v.co.y, z - thickness)) for v in verts_top]
        bm.faces.new(list(reversed(verts_bot)))
        for i in range(segs):
            ni = (i + 1) % segs
            bm.faces.new((verts_top[i], verts_bot[i], verts_bot[ni], verts_top[ni]))
    return _finish_mesh(bm, name, col, mat, smooth=True)


def _make_ring(name, col, r_in, r_out, z, mat, cx=0.0, cy=0.0, segs=48, thickness=0.08):
    bm = bmesh.new()
    t_in, t_out, b_in, b_out = [], [], [], []
    for i in range(segs):
        a = (i / segs) * math.tau
        ca, sa = math.cos(a), math.sin(a)
        t_in.append(bm.verts.new((cx + ca * r_in, cy + sa * r_in, z)))
        t_out.append(bm.verts.new((cx + ca * r_out, cy + sa * r_out, z)))
        b_in.append(bm.verts.new((cx + ca * r_in, cy + sa * r_in, z - thickness)))
        b_out.append(bm.verts.new((cx + ca * r_out, cy + sa * r_out, z - thickness)))
    for i in range(segs):
        ni = (i + 1) % segs
        bm.faces.new((t_in[i], t_out[i], t_out[ni], t_in[ni]))
        bm.faces.new((t_out[i], b_out[i], b_out[ni], t_out[ni]))
        bm.faces.new((b_in[i], t_in[i], t_in[ni], b_in[ni]))
    return _finish_mesh(bm, name, col, mat, smooth=True)


def _make_polygon_slab(name, col, pts_xy, z_top, z_bot, mat):
    bm = bmesh.new()
    vt = [bm.verts.new((x, y, z_top)) for x, y in pts_xy]
    vb = [bm.verts.new((x, y, z_bot)) for x, y in pts_xy]
    bm.faces.new(vt)
    bm.faces.new(list(reversed(vb)))
    n = len(pts_xy)
    for i in range(n):
        ni = (i + 1) % n
        bm.faces.new((vt[i], vb[i], vb[ni], vt[ni]))
    return _finish_mesh(bm, name, col, mat, smooth=False)


def _build_contoured_beach(col, m):
    """Curved white-sand crescent on the East coast sloping smoothly from Z=0.0 down under ocean Z=-2.30."""
    ny = 40
    nx = 24
    y_min, y_max = -46.0, 108.0
    bm = bmesh.new()
    grid = []
    for j in range(ny + 1):
        ty = j / ny
        y = y_min + ty * (y_max - y_min)
        # Organic curved coastline bulge sweeping around East beach
        curve = math.sin((y + 20.0) * 0.032) * 18.0 + math.cos(y * 0.021) * 10.0
        x_land = 36.0 + max(0.0, (y - 35.0) * 0.72)
        if y < -18.0:
            x_land = 36.0
        x_shore = 98.0 + curve
        row = []
        for i in range(nx + 1):
            tx = i / nx
            x = x_land + tx * ((x_shore + 38.0) - x_land)
            # Smooth beach elevation profile: flat dry sand -> gentle slope -> underwater shelf
            if tx < 0.42:
                z = -0.02 - tx * 0.35
            elif tx < 0.78:
                u = (tx - 0.42) / 0.36
                z = -0.17 - (u ** 1.35) * 2.15
            else:
                u = (tx - 0.78) / 0.22
                z = -2.32 - u * 0.45
            # Keep sand smoothly below East Bridge deck (X∈[33..112], Y∈[0..8])
            if 33.0 <= x <= 114.0 and -2.0 <= y <= 10.0:
                z = min(z, -0.85)
            # Keep North end sloping gently under water
            if ty > 0.92:
                z -= ((ty - 0.92) / 0.08) * 1.4
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)
    for j in range(ny):
        for i in range(nx):
            bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
    return _finish_mesh(bm, "City_Beach_Crescent", col, m["sand"], smooth=True)


def _build_lotus_lake(col, m):
    """Organic twin-bay Lotus Lake (inspired by West Lake & Hoan Kiem) in NE park."""
    segs = 64
    pts = []
    cx, cy = 42.0, 68.0
    for i in range(segs):
        a = (i / segs) * math.tau
        # Organic pinched twin-bay contour so Red Lotus Bridge arcs right across the waist!
        r_x = 41.0 + 7.5 * math.cos(2 * a - 0.4)
        r_y = 29.0 + 6.0 * math.sin(3 * a)
        px = cx + math.cos(a) * r_x
        py = cy + math.sin(a) * r_y
        # Keep clear of core campus Y >= 27.5
        py = max(29.0, py)
        pts.append((px, py))

    # Translucent jade-teal water surface raised cleanly above grass pad (Z = +0.04) with stone embankment curb
    _make_polygon_slab("City_LotusLake_Water", col, pts, 0.04, -0.35, m["lotus_water"])

    # Stone embankment curb around lake perimeter
    for i in range(segs):
        p0 = pts[i]
        p1 = pts[(i + 1) % segs]
        make_beam(f"City_LakeCurb_{i:02d}", col, (p0[0], p0[1], 0.16), (p1[0], p1[1], 0.16), 0.62, m["granite_light"], segs=6)


def _add_dashed_line(col, name, p1, p2, m, dash=3.0, gap=2.5, width=0.22, z=0.075):
    dx, dy = p2[0] - p1[0], p2[1] - p1[1]
    dist = math.hypot(dx, dy)
    if dist < 0.5:
        return
    ux, uy = dx / dist, dy / dist
    ang = math.atan2(dy, dx)
    s = 1.0
    idx = 0
    while s + dash < dist - 1.0:
        xm = p1[0] + ux * (s + dash * 0.5)
        ym = p1[1] + uy * (s + dash * 0.5)
        make_beveled_box(f"{name}_{idx}", col, (dash, width, 0.025), (xm, ym, z), m["road_mark"], bevel=0.004, rot_xyz=(0, 0, ang))
        s += dash + gap
        idx += 1


def _add_zebra_crossing(col, name, cx, cy, road_w, horiz=True, m=None, z=0.075):
    n = 7
    spacing = road_w / (n + 1)
    for i in range(n):
        off = -road_w * 0.5 + (i + 1) * spacing
        if horiz:
            make_beveled_box(f"{name}_{i}", col, (spacing * 0.52, 2.8, 0.025), (cx + off, cy, z), m["road_mark"], bevel=0.004)
        else:
            make_beveled_box(f"{name}_{i}", col, (2.8, spacing * 0.52, 0.025), (cx, cy + off, z), m["road_mark"], bevel=0.004)


def build_terrain_roads_water(sc, m):
    col = _fresh_col("09_City_Terrain_Infra", sc.collection)

    # ---------- 1. NON-DESTRUCTIVE LAND MASSES (exact cutouts around Core Campus & Marina!) ----------
    # A. West Hanoi Old Quarter & Boulevard District (X∈[-136..-37.1], Y∈[-96..+126])
    make_beveled_box("City_Land_West", col, (98.9, 222.0, 2.05), (-86.55, 15.0, -1.03), m["sidewalk"], bevel=0.08)

    # B. North Lakeside Park & Metro Corridor — organic coastal eastern edge so East white-sand beach runs cleanly N-S!
    north_park_pts = [
        (-37.1, 22.1),
        (56.0, 22.1),
        (78.0, 34.0),
        (96.0, 52.0),
        (114.0, 72.0),
        (134.0, 94.0),
        (146.0, 114.0),
        (146.0, 126.0),
        (-37.1, 126.0),
    ]
    _make_polygon_slab("City_Land_NorthPark", col, north_park_pts, -0.02, -2.18, m["grass"])

    # C. East Promenade Buffer (adjacent to Core Island east edge X∈[33.1..62.0], Y∈[-40..+22.1])
    # Notice: gently steps under East Bridge deck Y∈[0..8], X>34 so bridge remains crisp!
    make_beveled_box("City_Land_EastSouth", col, (26.0, 22.0, 2.05), (46.0, -11.0, -1.03), m["grass"], bevel=0.08)
    make_beveled_box("City_Land_EastNorth", col, (26.0, 14.0, 2.05), (46.0, 15.1, -1.03), m["grass"], bevel=0.08)
    # Marina East Point concrete/granite plaza for the VN Flagpole Plaza
    make_beveled_box("City_Marina_EastPoint", col, (28.0, 22.0, 2.15), (47.0, -33.0, -1.02), m["granite_light"], bevel=0.08)

    # D. NW Park Lawn Pad under Metro & Park Walkways
    make_beveled_box("City_Park_NW_Lawn", col, (62.0, 56.0, 0.14), (-8.0, 70.0, -0.05), m["grass"], bevel=0.06)

    # E. NE Ferris Wheel & Amusement Plaza Pad (raised stone terrace facing lake & sea)
    _make_disc("City_Ferris_Plaza", col, 30.0, 0.12, m["granite_light"], cx=108.0, cy=90.0, segs=40, thickness=0.6)

    # F. Subtle distant urban plinth North-West behind Metro for depth
    make_beveled_box("City_Land_FarNW_Grass", col, (68.0, 48.0, 0.10), (-102.0, 98.0, -0.02), m["grass"], bevel=0.06)

    # ---------- 2. CONTEMPORARY COASTAL ROAD NETWORK ----------
    # West Main Boulevard (X∈[-57..-41], width 16m, running from Y=-95 to Y=+34)
    make_beveled_box("City_Road_WestBlvd", col, (16.0, 132.0, 0.08), (-49.0, -29.0, 0.025), m["asphalt"], bevel=0.02)
    _add_dashed_line(col, "City_Dash_West", (-49.0, -90.0), (-49.0, 18.0), m)
    _add_zebra_crossing(col, "City_Zebra_S1", -49.0, -28.0, 15.0, horiz=True, m=m)
    _add_zebra_crossing(col, "City_Zebra_S2", -49.0, 12.0, 15.0, horiz=True, m=m)

    # Hanoi Old Quarter Side Street (Westward from main blvd at Y=-44)
    make_beveled_box("City_Road_HQ_Cross", col, (80.0, 11.0, 0.08), (-96.0, -44.0, 0.025), m["asphalt"], bevel=0.02)
    _add_dashed_line(col, "City_Dash_Cross", (-132.0, -44.0), (-58.0, -44.0), m)
    _add_zebra_crossing(col, "City_Zebra_Cross", -59.5, -44.0, 10.0, horiz=False, m=m)

    # Hanoi Old Quarter Far West Lane (X=-96, Y∈[-94..+14])
    make_beveled_box("City_Road_HQ_Inner", col, (9.5, 108.0, 0.08), (-96.0, -40.0, 0.025), m["asphalt"], bevel=0.02)

    # NW Roundabout centered at (-56, 32)
    _make_ring("City_Roundabout_Asphalt", col, 6.2, 16.5, 0.068, m["asphalt"], cx=-56.0, cy=32.0, segs=48, thickness=0.08)
    _make_disc("City_Roundabout_Island", col, 6.1, 0.24, m["grass"], cx=-56.0, cy=32.0, segs=36, thickness=0.26)
    _make_ring("City_Roundabout_Curb", col, 5.8, 6.4, 0.30, m["granite_light"], cx=-56.0, cy=32.0, segs=36, thickness=0.14)
    # Sculpted modern monument spire in roundabout center
    make_cylinder("City_Roundabout_Plinth", col, 2.0, 1.7, 0.9, (-56.0, 32.0, 0.65), m["granite_light"], segs=16)
    make_cylinder("City_Roundabout_Spire", col, 0.65, 0.14, 5.2, (-56.0, 32.0, 3.4), m["ferris_gold"], segs=12)

    # NW Extension Boulevard toward (-134, 62)
    make_beveled_box("City_Road_NW", col, (88.0, 14.0, 0.08), (-102.0, 48.0, 0.025), m["asphalt"], bevel=0.02, rot_xyz=(0, 0, -0.34))
    # North Park Connector Road past Metro Station
    make_beveled_box("City_Road_NE", col, (96.0, 11.5, 0.08), (-14.0, 32.0, 0.025), m["asphalt"], bevel=0.02)
    _add_dashed_line(col, "City_Dash_NE", (-42.0, 32.0), (28.0, 32.0), m)

    # South Marina Quay Boulevard curving West of the open Marina basin (X∈[-41..-37] quay + SE road edge)
    make_beveled_box("City_Quay_West", col, (7.0, 56.0, 0.24), (-40.5, -50.0, -0.02), m["granite_light"], bevel=0.04)
    make_beveled_box("City_Quay_East", col, (6.0, 26.0, 0.24), (36.0, -35.0, -0.02), m["granite_light"], bevel=0.04)

    # ---------- 3. LOTUS LAKE & PARK WALKWAYS ----------
    _build_lotus_lake(col, m)

    # ---------- 4. EAST WHITE-SAND BEACH, VOLLEYBALL COURT & TIMBER PIER ----------
    _build_contoured_beach(col, m)

    # Beach Volleyball Court on dry white sand at (72, -16)
    vcx, vcy = 72.0, -16.0
    make_beveled_box("City_Volley_Border", col, (16.2, 8.2, 0.05), (vcx, vcy, -0.14), m["road_mark"], bevel=0.01)
    make_beveled_box("City_Volley_Sand", col, (15.7, 7.7, 0.06), (vcx, vcy, -0.13), m["sand"], bevel=0.01)
    for sy in (-4.2, 4.2):
        make_cylinder(f"City_VPost_{sy}", col, 0.06, 0.05, 2.55, (vcx, vcy + sy, 1.15), m["hanoi_wood"], segs=8)
    make_beveled_box("City_VNet", col, (0.04, 8.4, 0.92), (vcx, vcy, 1.92), m["fabric_cream"], bevel=0.005)

    # Scenic East Timber Pier extending into the turquoise bay at Y=18 (cleanly off the open beach!)
    make_beveled_box("City_EastPier_Deck", col, (48.0, 3.8, 0.36), (132.0, 18.0, -0.45), m["timber"], bevel=0.03)
    for px in range(110, 156, 6):
        for sy in (-1.65, 1.65):
            make_cylinder(f"City_EPierP_{px}_{sy}", col, 0.16, 0.16, 3.0, (px, 18.0 + sy, -1.95), m["hanoi_wood"], segs=8)
            make_beveled_box(f"City_EPierR_{px}_{sy}", col, (0.12, 0.12, 0.98), (px, 18.0 + sy, 0.18), m["steel"], bevel=0.01)
    for sy in (-1.65, 1.65):
        make_beam(f"City_EPierRail_{sy}", col, (108.0, 18.0 + sy, 0.65), (156.0, 18.0 + sy, 0.65), 0.06, m["steel"])

    return col
