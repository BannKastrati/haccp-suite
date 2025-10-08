using System;
using System.ComponentModel.DataAnnotations;

namespace HaccpSuite.Core.Entities
{
    public class ChecklistRunItem
    {
        public int Id { get; set; }

        public int ChecklistRunId { get; set; }
        public int ChecklistTemplateItemId { get; set; }

        public int Order { get; set; }

        // Fushat e përgjigjeve (përdor atë që i shkon tipit të pyetjes)
        public bool? YesNo { get; set; }
        public double? Number { get; set; }

        [MaxLength(2000)]
        public string? Text { get; set; }

        public DateTime? DateTime { get; set; }
        public double? Temperature { get; set; }

        /// JSON me opsione të zgjedhura (për SelectOne/SelectMany)
        public string? SelectedOptionsJson { get; set; }

        public bool IsCompliant { get; set; }

        public ChecklistRun? Run { get; set; }
        public ChecklistTemplateItem? TemplateItem { get; set; }
    }
}
