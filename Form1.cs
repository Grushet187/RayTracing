using System;
using System.IO;
using System.Windows.Forms;
using OpenTK;
using OpenTK.Graphics.OpenGL;

namespace RayTracing
{
    public partial class Form1 : Form
    {
        int BasicProgramID, BasicVertexShader, BasicFragmentShader;
        int vbo_position, vao;

        // Глобальные переменные для управления с клавиатуры (Задания 3 и 4)
        int traceDepth = 4; // Глубина рейтрейсинга
        int materialType = 3; // 1 - Матовый, 2 - Зеркало, 3 - Стекло
        float sphereReflection = 0.0f;
        float sphereRefraction = 0.9f;
        Vector3 sphereColor = new Vector3(1.0f, 1.0f, 1.0f); // Белый по умолчанию

        public Form1()
        {
            InitializeComponent();
            glControl1.Dock = DockStyle.Fill;
            UpdateTitle();
        }

        // ПЕРЕХВАТ НАЖАТИЙ КЛАВИАТУРЫ
        protected override bool ProcessCmdKey(ref Message msg, Keys keyData)
        {
            // Управление глубиной луча (стрелки Вверх/Вниз)
            if (keyData == Keys.Up) traceDepth = Math.Min(10, traceDepth + 1);
            if (keyData == Keys.Down) traceDepth = Math.Max(1, traceDepth - 1);

            // Управление типом материала главного шара (Клавиши 1, 2, 3)
            if (keyData == Keys.D1) { materialType = 1; sphereReflection = 0.0f; sphereRefraction = 0.0f; } // Матовый
            if (keyData == Keys.D2) { materialType = 2; sphereReflection = 0.85f; sphereRefraction = 0.0f; } // Зеркало
            if (keyData == Keys.D3) { materialType = 3; sphereReflection = 0.0f; sphereRefraction = 0.9f; } // Стекло

            // Случайный цвет по нажатию на 'C'
            if (keyData == Keys.C)
            {
                Random rnd = new Random();
                sphereColor = new Vector3((float)rnd.NextDouble(), (float)rnd.NextDouble(), (float)rnd.NextDouble());
            }

            UpdateTitle();
            glControl1.Invalidate(); // Запрашиваем перерисовку кадра
            return base.ProcessCmdKey(ref msg, keyData);
        }

        private void UpdateTitle()
        {
            string matName = materialType == 1 ? "Матовый" : materialType == 2 ? "Зеркало" : "Стекло";
            this.Text = $"Рейтрейсинг | Глубина: {traceDepth} | Материал: {matName} | Управление: 1, 2, 3, Вверх, Вниз, 'C'";
        }

        private void glControl1_Load(object sender, EventArgs e) { InitShaders(); }
        private void glControl1_Resize(object sender, EventArgs e) { GL.Viewport(0, 0, glControl1.Width, glControl1.Height); }

        private void glControl1_Paint(object sender, PaintEventArgs e)
        {
            GL.Clear(ClearBufferMask.ColorBufferBit | ClearBufferMask.DepthBufferBit);
            GL.UseProgram(BasicProgramID);

            // ПЕРЕДАЧА UNIFORM ПАРАМЕТРОВ В ШЕЙДЕР
            GL.Uniform1(GL.GetUniformLocation(BasicProgramID, "uAspect"), (float)glControl1.Width / (float)glControl1.Height);
            GL.Uniform1(GL.GetUniformLocation(BasicProgramID, "uTraceDepth"), traceDepth);
            GL.Uniform1(GL.GetUniformLocation(BasicProgramID, "uMaterialType"), materialType);
            GL.Uniform1(GL.GetUniformLocation(BasicProgramID, "uSphereReflection"), sphereReflection);
            GL.Uniform1(GL.GetUniformLocation(BasicProgramID, "uSphereRefraction"), sphereRefraction);
            GL.Uniform3(GL.GetUniformLocation(BasicProgramID, "uSphereColor"), sphereColor);

            GL.BindVertexArray(vao);
            GL.DrawArrays(PrimitiveType.TriangleFan, 0, 4);
            GL.BindVertexArray(0);
            GL.UseProgram(0);
            glControl1.SwapBuffers();
        }

        void loadShader(String filename, ShaderType type, int program, out int address)
        {
            address = GL.CreateShader(type);
            try
            {
                string shaderCode = File.ReadAllText(filename, System.Text.Encoding.UTF8);
                int firstHash = shaderCode.IndexOf('#');
                if (firstHash > 0) shaderCode = shaderCode.Substring(firstHash);
                shaderCode = shaderCode.Replace("\r", "") + "\n\n\n\n";
                GL.ShaderSource(address, shaderCode);
            }
            catch (Exception ex) { MessageBox.Show($"Ошибка загрузки {filename}:\n{ex.Message}"); return; }

            GL.CompileShader(address);
            GL.GetShader(address, ShaderParameter.CompileStatus, out int status);
            if (status == 0) MessageBox.Show($"Ошибка в шейдере {filename}:\n{GL.GetShaderInfoLog(address)}");
            GL.AttachShader(program, address);
        }

        private void InitShaders()
        {
            BasicProgramID = GL.CreateProgram();
            loadShader("raytracing.vert", ShaderType.VertexShader, BasicProgramID, out BasicVertexShader);
            loadShader("raytracing.frag", ShaderType.FragmentShader, BasicProgramID, out BasicFragmentShader);
            GL.LinkProgram(BasicProgramID);

            Vector3[] vertdata = new Vector3[] {
                new Vector3(-1f, -1f, 0f), new Vector3( 1f, -1f, 0f),
                new Vector3( 1f,  1f, 0f), new Vector3(-1f,  1f, 0f)
            };

            vao = GL.GenVertexArray(); GL.BindVertexArray(vao);
            vbo_position = GL.GenBuffer(); GL.BindBuffer(BufferTarget.ArrayBuffer, vbo_position);
            GL.BufferData<Vector3>(BufferTarget.ArrayBuffer, (IntPtr)(vertdata.Length * Vector3.SizeInBytes), vertdata, BufferUsageHint.StaticDraw);
            int attribute_vpos = GL.GetAttribLocation(BasicProgramID, "vPosition");
            GL.EnableVertexAttribArray(attribute_vpos);
            GL.VertexAttribPointer(attribute_vpos, 3, VertexAttribPointerType.Float, false, 0, 0);
            GL.BindBuffer(BufferTarget.ArrayBuffer, 0); GL.BindVertexArray(0);
        }
    }
}