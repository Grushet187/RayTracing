#version 430
#define EPSILON 0.001
#define BIG 1000000.0

const int DIFFUSE_REFLECTION = 1;
const int MIRROR_REFLECTION = 2;
const int REFRACTION = 3;

out vec4 FragColor;
in vec2 texCoord;

uniform float uAspect;

struct SCamera { vec3 Position; vec3 View; vec3 Up; vec3 Side; vec2 Scale; };
struct SRay { vec3 Origin; vec3 Direction; };
struct SSphere { vec3 Center; float Radius; int MaterialIdx; };
struct STriangle { vec3 v1; vec3 v2; vec3 v3; int MaterialIdx; };
struct SIntersection { float Time; vec3 Point; vec3 Normal; vec3 Color; vec4 LightCoeffs; float ReflectionCoef; int MaterialType; };
struct SLight { vec3 Position; };
struct SMaterial { vec3 Color; vec4 LightCoeffs; float ReflectionCoef; int MaterialType; };

SCamera camera;
SLight lightSource;

STriangle triangles[10];
SSphere spheres[2];
SMaterial materials[6];

SRay GenerateRay() {
    vec2 coords = texCoord;
    coords.x *= uAspect;
    vec3 dir = camera.View + camera.Side * coords.x * camera.Scale.x + camera.Up * coords.y * camera.Scale.y;
    return SRay(camera.Position, normalize(dir));
}

void InitializeCamera() {
    camera.Position = vec3(0.0, 0.0, -6.0);
    camera.View = vec3(0.0, 0.0, 1.0);
    camera.Up = vec3(0.0, 1.0, 0.0);
    camera.Side = vec3(1.0, 0.0, 0.0);
    camera.Scale = vec2(0.8);
}

void InitializeLight() { 
    lightSource.Position = vec3(3.0, 4.0, -1.0); 
}

void InitializeMaterials()
{
    vec4 lightCoeffs = vec4(0.4, 0.9, 0.2, 128.0);
    
    materials[0].Color = vec3(1.0, 1.0, 1.0);
    materials[0].LightCoeffs = lightCoeffs;
    materials[0].ReflectionCoef = 0.9;
    materials[0].MaterialType = 3;
    
    materials[1].Color = vec3(0.2, 0.3, 0.9);
    materials[1].LightCoeffs = lightCoeffs;
    materials[1].ReflectionCoef = 0.85;
    materials[1].MaterialType = 2;
    
    materials[2].Color = vec3(1.0, 0.0, 0.0);
    materials[2].LightCoeffs = lightCoeffs;
    materials[2].ReflectionCoef = 0.0;
    materials[2].MaterialType = 1;
    
    materials[3].Color = vec3(0.0, 1.0, 0.0);
    materials[3].LightCoeffs = lightCoeffs;
    materials[3].ReflectionCoef = 0.0;
    materials[3].MaterialType = 1;
    
    materials[4].Color = vec3(0.0, 1.0, 1.0);
    materials[4].LightCoeffs = lightCoeffs;
    materials[4].ReflectionCoef = 0.0;
    materials[4].MaterialType = 1;
    
    materials[5].Color = vec3(1.0, 1.0, 1.0);
    materials[5].LightCoeffs = lightCoeffs;
    materials[5].ReflectionCoef = 0.0;
    materials[5].MaterialType = 1;
}
void InitializeScene() {
    triangles[0] = STriangle(vec3(-5,-5,-5), vec3(-5, 5,-5), vec3(-5, 5, 5), 2);
    triangles[1] = STriangle(vec3(-5,-5,-5), vec3(-5, 5, 5), vec3(-5,-5, 5), 2);
    triangles[2] = STriangle(vec3( 5,-5,-5), vec3( 5, 5, 5), vec3( 5, 5,-5), 3);
    triangles[3] = STriangle(vec3( 5,-5,-5), vec3( 5,-5, 5), vec3( 5, 5, 5), 3);
    triangles[4] = STriangle(vec3(-5,-5, 5), vec3(-5, 5, 5), vec3( 5, 5, 5), 4);
    triangles[5] = STriangle(vec3(-5,-5, 5), vec3( 5, 5, 5), vec3( 5,-5, 5), 4);
    triangles[6] = STriangle(vec3(-5,-5,-5), vec3( 5,-5, 5), vec3( 5,-5,-5), 5);
    triangles[7] = STriangle(vec3(-5,-5,-5), vec3(-5,-5, 5), vec3( 5,-5, 5), 5);
    triangles[8] = STriangle(vec3(-5, 5,-5), vec3( 5, 5,-5), vec3( 5, 5, 5), 5);
    triangles[9] = STriangle(vec3(-5, 5,-5), vec3(-5, 5, 5), vec3( 5, 5, 5), 5);
    spheres[0] = SSphere(vec3(-1.7, -2.2, 0.0), 1.8, 0);
    spheres[1] = SSphere(vec3(2.0, -2.5, 2.0), 1.5, 1);
}

bool IntersectSphere(SSphere sphere, SRay ray, out float t) {
    vec3 oc = ray.Origin - sphere.Center;
    float a = dot(ray.Direction, ray.Direction);
    float b = 2.0 * dot(oc, ray.Direction);
    float c = dot(oc, oc) - sphere.Radius * sphere.Radius;
    float d = b*b - 4.0*a*c;
    if(d < 0.0) return false;
    d = sqrt(d);
    float t1 = (-b - d) / (2.0 * a);
    float t2 = (-b + d) / (2.0 * a);
    t = min(t1, t2);
    if(t < EPSILON) t = max(t1, t2);
    return t > EPSILON;
}

bool IntersectTriangle(SRay ray, vec3 v0, vec3 v1, vec3 v2, out float t) {
    vec3 e1 = v1 - v0;
    vec3 e2 = v2 - v0;
    vec3 p = cross(ray.Direction, e2);
    float det = dot(e1, p);
    if(abs(det) < EPSILON) return false;
    float invDet = 1.0 / det;
    vec3 T = ray.Origin - v0;
    float u = dot(T, p) * invDet;
    if(u < 0.0 || u > 1.0) return false;
    vec3 q = cross(T, e1);
    float v = dot(ray.Direction, q) * invDet;
    if(v < 0.0 || u + v > 1.0) return false;
    t = dot(e2, q) * invDet;
    return t > EPSILON;
}

bool Raytrace(SRay ray, out SIntersection hit) {
    hit.Time = BIG;
    bool result = false;
    for(int i=0; i<2; i++) {
        float t;
        if(IntersectSphere(spheres[i], ray, t)) {
            if(t < hit.Time) {
                hit.Time = t;
                hit.Point = ray.Origin + ray.Direction * t;
                hit.Normal = normalize(hit.Point - spheres[i].Center);
                SMaterial mat = materials[spheres[i].MaterialIdx];
                hit.Color = mat.Color; hit.LightCoeffs = mat.LightCoeffs;
                hit.ReflectionCoef = mat.ReflectionCoef; hit.MaterialType = mat.MaterialType;
                result = true;
            }
        }
    }
    for(int i=0; i<10; i++) {
        float t;
        if(IntersectTriangle(ray, triangles[i].v1, triangles[i].v2, triangles[i].v3, t)) {
            if(t < hit.Time) {
                hit.Time = t;
                hit.Point = ray.Origin + ray.Direction * t;
                hit.Normal = normalize(cross(triangles[i].v2 - triangles[i].v1, triangles[i].v3 - triangles[i].v1));
                SMaterial mat = materials[triangles[i].MaterialIdx];
                hit.Color = mat.Color; hit.LightCoeffs = mat.LightCoeffs;
                hit.ReflectionCoef = mat.ReflectionCoef; hit.MaterialType = mat.MaterialType;
                result = true;
            }
        }
    }
    return result;
}

float Shadow(vec3 point) {
    vec3 dir = normalize(lightSource.Position - point);
    float dist = distance(lightSource.Position, point);
    SRay ray = SRay(point + dir * EPSILON, dir);
    SIntersection hit;
    if(Raytrace(ray, hit)) {
        if(hit.Time < dist) return 0.2; 
    }
    return 1.0; 
}

vec3 Phong(SIntersection hit) {
    vec3 L = normalize(lightSource.Position - hit.Point);
    vec3 V = normalize(camera.Position - hit.Point);
    vec3 R = reflect(-L, hit.Normal);
    float diffuse = max(dot(hit.Normal, L), 0.0);
    float specular = pow(max(dot(V, R), 0.0), hit.LightCoeffs.w);
    float shadow = Shadow(hit.Point);
    vec3 ambient = hit.LightCoeffs.x * hit.Color;
    vec3 diff = hit.LightCoeffs.y * diffuse * hit.Color * shadow;
    vec3 spec = hit.LightCoeffs.z * specular * shadow * vec3(1.0);
    return ambient + diff + spec;
}

vec3 Trace(SRay ray)
{
    vec3 result = vec3(0.0);
    float contribution = 1.0;
    for(int depth = 0; depth < 4; depth++)
    {
        SIntersection hit;
        if(!Raytrace(ray, hit)) break;
        if (hit.MaterialType != 3)
        {
            result += contribution * (1.0 - hit.ReflectionCoef) * Phong(hit);
        }
        if(hit.MaterialType == 2)
        {
            contribution *= hit.ReflectionCoef;
            vec3 reflectDir = reflect(ray.Direction, hit.Normal);
            ray.Origin = hit.Point + reflectDir * 0.001;
            ray.Direction = reflectDir;
        } 
        else if (hit.MaterialType == 3)
        {
            float ior = 1.5;
            float eta = 1.0 / ior;
            vec3 N = hit.Normal;
            if (dot(ray.Direction, N) > 0.0)
            {
                N = -N;
                eta = ior;
            }
            vec3 refractDir = refract(ray.Direction, N, eta);
            if (length(refractDir) < 0.001)
            {
                refractDir = reflect(ray.Direction, N);
            }
            ray.Origin = hit.Point + refractDir * 0.001;
            ray.Direction = refractDir;
            contribution *= 0.9;
        } 
        else
        {
            break;
        }
    }
    return result;
}

void main() {
    InitializeCamera();
    InitializeLight();
    InitializeMaterials();
    InitializeScene();
    SRay ray = GenerateRay();
    vec3 color = Trace(ray);
    color = pow(color, vec3(0.8));
    FragColor = vec4(color, 1.0);
}