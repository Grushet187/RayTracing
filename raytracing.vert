#version 430
layout(location = 0) in vec3 vPosition;
out vec2 texCoord;
void main()
{
    gl_Position = vec4(vPosition, 1.0);
    texCoord = vPosition.xy;
}