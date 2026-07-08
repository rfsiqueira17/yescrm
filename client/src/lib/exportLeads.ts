import * as XLSX from 'xlsx';
import * as html2pdf from 'html2pdf.js';

export interface ExportLeadData {
  id: number;
  name: string;
  phone?: string | null;
  email?: string | null;
  childName?: string | null;
  childAge?: number | null;
  createdAt: Date;
  observations?: string;
}

export const exportLeadsToExcel = (
  leads: ExportLeadData[],
  listName: string
) => {
  const worksheet = XLSX.utils.json_to_sheet(
    leads.map(lead => ({
      'Nome': lead.name,
      'Telefone': lead.phone || '-',
      'Email': lead.email || '-',
      'Filho': lead.childName || '-',
      'Idade': lead.childAge || '-',
      'Observações': lead.observations || '-',
      'Data de Criação': new Date(lead.createdAt).toLocaleDateString('pt-BR'),
    }))
  );

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, listName);
  XLSX.writeFile(workbook, `Leads_${listName}_${new Date().toLocaleDateString('pt-BR')}.xlsx`);
};

export const exportLeadsToPDF = (
  leads: ExportLeadData[],
  listName: string
) => {
  const htmlContent = `
    <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          h1 { color: #dc2626; text-align: center; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th { background-color: #dc2626; color: white; padding: 10px; text-align: left; }
          td { border: 1px solid #ddd; padding: 8px; }
          tr:nth-child(even) { background-color: #f9fafb; }
        </style>
      </head>
      <body>
        <h1>Relatório de Leads - ${listName}</h1>
        <p>Gerado em: ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}</p>
        <table>
          <thead>
            <tr>
              <th>Nome</th>
              <th>Telefone</th>
              <th>Email</th>
              <th>Filho</th>
              <th>Idade</th>
              <th>Observações</th>
              <th>Data de Criação</th>
            </tr>
          </thead>
          <tbody>
            ${leads.map(lead => `
              <tr>
                <td>${lead.name}</td>
                <td>${lead.phone || '-'}</td>
                <td>${lead.email || '-'}</td>
                <td>${lead.childName || '-'}</td>
                <td>${lead.childAge || '-'}</td>
                <td>${lead.observations || '-'}</td>
                <td>${new Date(lead.createdAt).toLocaleDateString('pt-BR')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </body>
    </html>
  `;

  const element = document.createElement('div');
  element.innerHTML = htmlContent;

  const opt = {
    margin: 10,
    filename: `Leads_${listName}_${new Date().toLocaleDateString('pt-BR')}.pdf`,
    image: { type: 'png' as const, quality: 0.98 },
    html2canvas: { scale: 2 },
    jsPDF: { orientation: 'landscape', unit: 'mm', format: 'a4' },
  };

  (html2pdf as any).default().set(opt).from(element).save();
};
