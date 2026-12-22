using System;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Text;
using System.Windows.Forms;

internal static class TwinVisLauncher
{
    [STAThread]
    private static int Main(string[] args)
    {
        try
        {
            string directory = AppDomain.CurrentDomain.BaseDirectory;
            bool standalone = Path.GetFileNameWithoutExtension(Application.ExecutablePath) == "TwinVis Runtime";
            bool lan = standalone || args.Length > 0 && args[0] == "--lan";
            string python = Path.Combine(directory, ".runtime", lan ? "python.exe" : "pythonw.exe");
            string entry = Path.Combine(directory, standalone ? "lan_start.py" : lan ? "viewer.py" : "launch.py");
            if (!File.Exists(python) || !File.Exists(entry))
                throw new InvalidOperationException("Bitte die EXE im TwinVis-Ordner starten und einmal Setup.ps1 ausführen.");

            var arguments = new[] { "-X", "utf8", entry }.Concat(standalone ? args : lan ? args.Skip(1) : new[] { "--desktop" }.Concat(args));
            using (Process.Start(new ProcessStartInfo
            {
                FileName = python,
                Arguments = string.Join(" ", arguments.Select(Quote)),
                WorkingDirectory = directory,
                UseShellExecute = false,
                CreateNoWindow = !lan
            })) { }
            return 0;
        }
        catch (Exception error)
        {
            MessageBox.Show(error.Message, "TwinVis Studio", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }

    private static string Quote(string argument)
    {
        var result = new StringBuilder("\"");
        int slashes = 0;
        foreach (char character in argument)
        {
            if (character == '\\')
            {
                slashes++;
                continue;
            }
            result.Append('\\', character == '"' ? slashes * 2 + 1 : slashes);
            result.Append(character);
            slashes = 0;
        }
        return result.Append('\\', slashes * 2).Append('"').ToString();
    }
}
