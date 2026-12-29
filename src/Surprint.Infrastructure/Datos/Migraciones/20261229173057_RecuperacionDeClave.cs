using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Surprint.Infrastructure.Datos.Migraciones
{
    /// <inheritdoc />
    public partial class RecuperacionDeClave : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "RecuperacionHash",
                table: "Usuarios",
                type: "nvarchar(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "RecuperacionPedida",
                table: "Usuarios",
                type: "datetime2",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Usuarios_RecuperacionHash",
                table: "Usuarios",
                column: "RecuperacionHash");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Usuarios_RecuperacionHash",
                table: "Usuarios");

            migrationBuilder.DropColumn(
                name: "RecuperacionHash",
                table: "Usuarios");

            migrationBuilder.DropColumn(
                name: "RecuperacionPedida",
                table: "Usuarios");
        }
    }
}
