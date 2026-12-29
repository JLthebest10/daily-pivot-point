import bpy,numpy as np,math
from mathutils import Vector,Matrix
def nova(res=(960,660),amostras=24):
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene
    s.render.engine='CYCLES';c=s.cycles;c.device='CPU';c.samples=amostras;c.use_adaptive_sampling=False;c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.denoising_prefilter='FAST';c.max_bounces=2;c.diffuse_bounces=1;c.glossy_bounces=1;c.caustics_reflective=False;c.caustics_refractive=False;c.use_light_tree=False
    s.render.resolution_x,s.render.resolution_y=res;s.render.threads_mode='AUTO';s.render.use_persistent_data=True
    s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.05,.05,.056,1);w.node_tree.nodes['Background'].inputs[1].default_value=1
    return s
def mat(n,cor,rug=.5,metal=0,**k):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*(cor if hasattr(cor,'__len__') else (cor,cor,cor*1.04)),1);b.inputs['Roughness'].default_value=rug;b.inputs['Metallic'].default_value=metal
    for a,v in k.items(): b.inputs[a].default_value=v
    return m
def corpo(P,Q):
    me=bpy.data.meshes.new('corpo');me.from_pydata(P.tolist(),[],[list(q) if q[2]!=q[3] else list(q[:3]) for q in Q.tolist()]);me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    o=bpy.data.objects.new('corpo',me);bpy.context.collection.objects.link(o)
    a=me.color_attributes.new('cor','FLOAT_COLOR','POINT');m=bpy.data.materials.new('pele');m.use_nodes=True;nt=m.node_tree;b=nt.nodes['Principled BSDF'];at=nt.nodes.new('ShaderNodeVertexColor');at.layer_name='cor';nt.links.new(at.outputs[0],b.inputs['Base Color'])
    b.inputs['Roughness'].default_value=.42;b.inputs['Coat Weight'].default_value=.12;b.inputs['Coat Roughness'].default_value=.3;me.materials.append(m);return o
def pinta(o,cor): o.data.color_attributes['cor'].data.foreach_set('color',np.c_[cor,np.ones(len(cor))].astype(np.float32).ravel())
def luz(pos,alvo,tam,pot,cor=(1,1,1)):
    l=bpy.data.lights.new('l','AREA');l.size=tam;l.energy=pot;l.color=cor;o=bpy.data.objects.new('l',l);bpy.context.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(alvo)-Vector(pos)).to_track_quat('-Z','Y').to_euler();return o
def camera(pos,alvo,lente=55):
    c=bpy.data.cameras.new('c');c.lens=lente;o=bpy.data.objects.new('c',c);bpy.context.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(alvo)-Vector(pos)).to_track_quat('-Z','Y').to_euler();bpy.context.scene.camera=o;return o
def grava(f): bpy.context.scene.render.filepath=f;bpy.ops.render.render(write_still=True)

def bermuda(BM):
    P=BM['P'];me=bpy.data.meshes.new('bermuda');me.from_pydata(P.tolist(),[],[list(q) if q[2]!=q[3] else list(q[:3]) for q in BM['T'].tolist()]);me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    o=bpy.data.objects.new('bermuda',me);bpy.context.collection.objects.link(o);a=me.attributes.new('rep','FLOAT_VECTOR','POINT');a.data.foreach_set('vector',P.ravel())
    m=bpy.data.materials.new('tecido');m.use_nodes=True;nt=m.node_tree;b=nt.nodes['Principled BSDF'];L=nt.links.new;at=nt.nodes.new('ShaderNodeAttribute');at.attribute_name='rep'
    b.inputs['Roughness'].default_value=.66;b.inputs['Sheen Weight'].default_value=.05;b.inputs['Sheen Roughness'].default_value=.45;b.inputs['Specular IOR Level'].default_value=.25
    # cós: faixa um pouco mais clara; dobras leves do tecido
    sx=nt.nodes.new('ShaderNodeSeparateXYZ');L(at.outputs['Vector'],sx.inputs[0]);cr=nt.nodes.new('ShaderNodeMapRange');L(sx.outputs[2],cr.inputs[0]);z=float(BM['cint'])-.034
    for i,x in enumerate((z-.0015,z+.0015,0,1)): cr.inputs[i+1].default_value=x
    mx=nt.nodes.new('ShaderNodeMix');mx.data_type='RGBA';L(cr.outputs[0],mx.inputs[0]);mx.inputs[6].default_value=(.0042,.0042,.0046,1);mx.inputs[7].default_value=(.0095,.0095,.0105,1);L(mx.outputs[2],b.inputs['Base Color'])
    mp=nt.nodes.new('ShaderNodeMapping');L(at.outputs['Vector'],mp.inputs[0]);mp.inputs['Scale'].default_value=(17,17,5);no=nt.nodes.new('ShaderNodeTexNoise');L(mp.outputs[0],no.inputs['Vector']);no.inputs['Scale'].default_value=1;no.inputs['Detail'].default_value=1.5
    bp=nt.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.55;bp.inputs['Distance'].default_value=.012;L(no.outputs[0],bp.inputs['Height']);L(bp.outputs[0],b.inputs['Normal'])
    me.materials.append(m);s=o.modifiers.new('s','SOLIDIFY');s.thickness=.0035;s.offset=-1;return o
